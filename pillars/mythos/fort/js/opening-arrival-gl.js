/* Section 3 / Priority 1 — Live 3D Renderer for Opening Refugee Convoy,
   Unloading Staging Piles, Named Settlers, and Validated Clearing Preview.
   Uses the existing WebGL2 instanced pipeline (T.kit, T.crew, T.under, crowd.put)
   so every wagon, horse, settler, and staged supply pile is visibly rendered in 3D. */

const CLOTH = [
  [.44, .34, .24],
  [.30, .38, .44],
  [.46, .28, .24],
  [.32, .40, .28],
  [.48, .42, .30],
  [.36, .30, .40],
];

const HORSE_COATS = [
  [.20, .10, .05, 0],
  [.11, .06, .035, 0],
  [.30, .24, .17, 0],
  [.16, .07, .035, 0],
];

const SPECIES_MODEL = {
  human: ["man", "woman"],
  elf: ["woman", "man"],
  dwarf: ["bearded", "farmer"],
  halfling: ["farmer", "woman"],
};

const SPECIES_SCALE = {
  human: 1.0,
  elf: 1.04,
  dwarf: 0.84,
  halfling: 0.72,
};

function fr(x) {
  return x - Math.floor(x);
}

/* Draw the active opening convoy (wagons, pulling horses, 9 named settlers,
   3D staging cargo piles, and clearing footprint preview markers).
   Returns true if the opening convoy was drawn (suppressing static camp.js). */
export function drawOpeningConvoy(crowd, T, size, big, t, put, shown) {
  const R = crowd?.realm;
  const op = R?.opening;
  if (!op || op.established || op.phase === "camp_complete") return false;

  const V = crowd.S;
  const L = crowd.L;
  const H = (x, y) => L.heightAt(x, y);
  const k = big;

  /* 1. Draw the 3 physical refugee wagons + 2 horses per wagon */
  for (let i = 0; i < op.wagons.length; i++) {
    const w = op.wagons[i];
    const [wx, wy] = w.pos;
    const h = H(wx, wy);
    if (!shown(V.project(wx, h, wy), 220)) continue;

    let dx = 1, dy = 0;
    if (w.targetBay && w.state === "pathing_to_site") {
      const tx = w.targetBay.x - wx, ty = w.targetBay.y - wy;
      const d = Math.hypot(tx, ty) || 1;
      dx = tx / d;
      dy = ty / d;
    }
    const moving = w.state === "approaching" || w.state === "pathing_to_site";
    const yaw = Math.atan2(dx, dy);
    const sd = fr(i * 0.37 + 0.17);

    /* Wagon rig + ground shadow */
    T.push(T.kit("wagon"), [wx, h, wy, yaw + (moving ? Math.sin(t * 3 + i * 5) * 0.01 : 0)], [0, sd, 0, k]);
    T.push(T.under, [wx, h, wy, 0.32 * k], [0.42, 0, 0, 0]);

    /* 2 pulling horses ahead of each wagon */
    const front = 0.46 * k;
    for (const side of [-1, 1]) {
      const hx = wx + dx * front + dy * side * 0.085 * k;
      const hy = wy + dy * front - dx * side * 0.085 * k;
      const hh = H(hx, hy);
      T.push(
        T.crew("horse"),
        [hx, hh, hy, yaw],
        [moving ? 13 : 12, t * 3.0 + i * 7 + side, sd + side * 0.2, size * 0.96],
        HORSE_COATS[(i * 2 + (side > 0 ? 1 : 0)) % HORSE_COATS.length]
      );
      T.push(T.under, [hx, hh, hy, 0.15 * k], [0.38, 0, 0, 0]);
    }
  }

  /* 2. Draw all 9 named founding refugees visibly accounted for */
  const site = op.selectedSite || op.previewSite;
  for (let i = 0; i < op.refugees.length; i++) {
    const ref = op.refugees[i];
    const w = op.wagons[i % Math.max(1, op.wagons.length)];
    if (!w) continue;
    const sd = fr(i * 0.377 + 0.13);
    const models = SPECIES_MODEL[ref.species] || SPECIES_MODEL.human;
    const who = models[i % models.length];
    const sc = SPECIES_SCALE[ref.species] || 1.0;
    const col = CLOTH[i % CLOTH.length];

    let rx = w.pos[0], ry = w.pos[1], act = 12, yaw = Math.PI * 0.5, gear = null, ph = t * 2.2 + sd * 30;

    if (op.phase === "convoy_arriving" || op.phase === "wagons_pathing") {
      if (i < op.wagons.length) {
        /* Wagon driver seated on wagon box */
        rx = w.pos[0] + 0.16 * k;
        ry = w.pos[1];
        act = 12;
      } else {
        /* Escorting settlers walking alongside wagons */
        const side = i % 2 === 0 ? 1 : -1;
        const offset = 0.75 + (i % 3) * 0.35;
        rx = w.pos[0] - 0.35 + ((i % 3) - 1) * 0.25;
        ry = w.pos[1] + side * offset;
        act = 1;
        ph = t * 5.2 + i * 2.1;
      }
    } else if (op.phase === "site_selection") {
      /* Settlers standing/scouting near their wagons while player picks the clearing */
      const ang = (i / Math.max(1, op.refugees.length)) * Math.PI * 2;
      rx = w.pos[0] + Math.cos(ang) * 1.1;
      ry = w.pos[1] + Math.sin(ang) * 1.1;
      yaw = ang + Math.PI;
      act = i % 3 === 0 ? 11 : 0;
    } else if (op.phase === "unloading_and_building" && site) {
      const stageX = site.stagingArea.x0 + 1.0;
      const stageY = site.stagingArea.y0 + 1.0;
      if (i < 4) {
        /* Unloaders visibly shuttling cargo from wagons to temp_staging */
        const trip = fr(t * 0.28 + sd) * 2;
        const going = trip <= 1;
        const u = going ? trip : 2 - trip;
        rx = w.pos[0] + (stageX - w.pos[0]) * u;
        ry = w.pos[1] + (stageY - w.pos[1]) * u;
        yaw = Math.atan2(stageX - w.pos[0], stageY - w.pos[1]) + (going ? 0 : Math.PI);
        act = going ? 6 : 1;
        gear = going ? ["carrylog"] : null;
        ph = t * 5.8 + i * 3;
      } else {
        /* Builders visibly raising the camp around the chosen clearing footprint */
        const ang = ((i - 4) / Math.max(1, op.refugees.length - 4)) * Math.PI * 2;
        rx = site.x + 0.5 + Math.cos(ang) * 1.45;
        ry = site.y + 0.5 + Math.sin(ang) * 1.45;
        yaw = Math.atan2(site.x + 0.5 - rx, site.y + 0.5 - ry);
        act = 4; // hammering/building
        gear = ["hammer"];
        ph = t * 6.2 + sd * 20;
      }
    }

    const rh = H(rx, ry);
    if (shown(V.project(rx, rh, ry), 140)) {
      put(who, rx, ry, rh, yaw, act, ph, sd, col, gear, sc);
    }
  }

  /* 3. Draw 3D staging cargo piles as supplies unload into temp_staging */
  if (site && (op.phase === "unloading_and_building" || op.phase === "site_selection")) {
    const sx = site.stagingArea.x0 + 0.5;
    const sy = site.stagingArea.y0 + 0.5;
    const stagingKey = { kind: "yard", id: "temp_staging" };
    const piles = [
      ["logs", "s_logs", 0, 0],
      ["stone", "s_stone", 1, 0],
      ["food", "p_food", 0, 1],
    ];
    for (const [commodity, rigName, ox, oy] of piles) {
      const qty = op.ledger ? op.ledger.locationQty(stagingKey, commodity) : 0;
      if (qty > 0 && typeof T.kit === "function") {
        const px = sx + ox;
        const py = sy + oy;
        const ph = H(px, py);
        const s = Math.min(1.2, 0.55 + Math.min(1, qty / 60) * 0.65) * k;
        T.push(T.kit(rigName), [px, ph, py, 0.3], [0, 0.2, 0, s]);
        T.push(T.under, [px, ph, py, 0.24 * s], [0.35, 0, 0, 0]);
      }
    }
  }

  /* 4. Draw 3D ground footprint / staging / wagon-bay preview rings during site_selection */
  if (op.phase === "site_selection" && op.previewSite) {
    const ps = op.previewSite;
    const fp = ps.footprint;
    const st = ps.stagingArea;
    const pulse = 0.55 + 0.25 * Math.sin(t * 4);
    const tint = ps.valid ? pulse : -pulse;
    for (let dy = 0; dy < fp.h; dy++) {
      for (let dx = 0; dx < fp.w; dx++) {
        const tx = fp.x0 + dx + 0.5;
        const ty = fp.y0 + dy + 0.5;
        T.push(T.under, [tx, H(tx, ty) + 0.03, ty, 0.45], [0, tint, 0, 0]);
      }
    }
    for (let dy = 0; dy < st.h; dy++) {
      for (let dx = 0; dx < st.w; dx++) {
        const tx = st.x0 + dx + 0.5;
        const ty = st.y0 + dy + 0.5;
        T.push(T.under, [tx, H(tx, ty) + 0.03, ty, 0.34], [0, tint * 0.8, 0, 0]);
      }
    }
    for (const bay of ps.wagonBays || []) {
      const tx = bay.x + 0.5;
      const ty = bay.y + 0.5;
      T.push(T.under, [tx, H(tx, ty) + 0.03, ty, 0.38], [0, tint * 0.65, 0, 0]);
    }
  }

  return true;
}
