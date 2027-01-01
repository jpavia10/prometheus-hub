/* Residential architectural craft helpers for cottages, houses, and townhouses (homes.js).
   Zero-dependency ES module using Fort primitives from ./build.js.
   Every non-dark primitive specifies an explicit material id m.
   Keep all 1x1 projections strictly inside tile bounds (|x|, |z| <= 0.48). */
import { DOOR, WINDOW } from "./ruler.js"; import { MAT as M, tone } from "./build.js";

const PI = Math.PI, HP = PI / 2;

/* Helper: tiny faceted box blossom/leaf cluster (no degenerate blobs or pole slivers). */
function leafCluster(B, x, y, z, s, c, yaw = 0, pitch = 0) {
  B.at(x, y, z, yaw, () => {
    B.box(0, 0, 0, s, s * .88, s * .92, { m: M.LEAF, c, ao: 1, taper: s * .14 });
    if (pitch) B.box(s * .18, s * .12, 0, s * .72, s * .68, s * .72, { m: M.LEAF, c: tone(c, 1.08), ao: 1, taper: s * .12 });
  });
}

/* Crossed hazel ridge spars (X-pegged pairs) and double horizontal ledger rods along soft thatch ridges.
   Called on LOD 0 only, stage "ridge". */
export function thatchRidgeSpars(B, r, ax, m, th, oak, part, solved = null) {
  if (B.lod !== 0) return;
  const pt = (a, c) => ax ? [c, a] : [a, c];
  const a0 = r.b0 + (r.end[0] ? .04 : .07), a1 = r.b1 - (r.end[1] ? .04 : .07);
  if (a1 - a0 < .08) return;
  const y = r.y + r.rise, key = r.g.n * 100 + 25;
  const hazel = { m: M.HAY, c: "#8f7748", ao: .85 };
  const rodMat = { m: M.HAY, c: "#86703f", ao: .8 };
  const n = Math.min(18, Math.max(3, Math.round((a1 - a0) / .14)));
  const span = a1 - a0;

  part("ridge", key, "set", () => {
    /* Double horizontal ledger rods running along each skirt of the ridge bolster. */
    const r0 = r.end[0] ? r.a0 + .02 : a0 - .025;
    const r1 = r.end[1] ? r.a1 - .02 : a1 + .025;
    if (r1 - r0 > .06) {
      const segs = Math.max(1, Math.min(6, Math.round((r1 - r0) / .5)));
      for (const s of [-1, 1]) {
        for (const v of [.044, .102]) {
          const yy = y + th + .024 - v * m;
          for (let i = 0; i < segs; i++) {
            const u0 = r0 + (r1 - r0) * i / segs, u1 = r0 + (r1 - r0) * (i + 1) / segs;
            const [mx, mz] = pt((u0 + u1) / 2, r.mid + s * v);
            if (solved && solved.hidden(r, mx, mz, yy - .01)) continue;
            const [x0, z0] = pt(u0, r.mid + s * v), [x1, z1] = pt(u1, r.mid + s * v);
            B.bar([x0, yy, z0], [x1, yy, z1], .0085, rodMat);
          }
        }
      }
    }

    /* Crossed X-pegged hazel spars straddling the crest. */
    for (let k = 0; k < n; k++) {
      const a = n === 1 ? (a0 + a1) / 2 : a0 + span * k / (n - 1);
      const [x, z] = pt(a, r.mid);
      if (solved && solved.hidden(r, x, z, y + th)) continue;
      B.at(x, y, z, ax ? HP : 0, () => {
        const zLo = .122, zHi = -.042;
        const yLo = th + .008 - zLo * m;
        const yHi = th + .046 + (-zHi) * m * .82;
        B.bar([-.004, yLo, zLo], [-.004, yHi, zHi], .0085, hazel);
        B.bar([.004, yLo, -zLo], [.004, yHi, -zHi], .0085, hazel);
        /* Tiny peg pin where the pair crosses above the bolster. */
        B.box(0, th + .040, 0, .016, .009, .009, { m: M.PLANK, c: "#b59262", ao: 1 });
      });
    }
  }, { w: .18 });
}

/* Compact lean-to thatched firewood shelter with stacked split logs against a free non-door wall.
   Called on cottage lv 1-2, LOD 0 only, stage "dressing". Expects B.at(w.x, 0, w.z, w.f * HP, ...). */
export function woodShelter(B, w, oak, roof, part, seed = 0) {
  if (B.lod !== 0) return;
  const len = w.u1 - w.u0;
  if (len < .6) return;
  const W = Math.min(.27, len * .38);
  const d = .070; /* roof overhang reaches +0.008 -> 0.078 from wall (<= 0.478 on 1x1). */
  const c = (seed >= 0 ? w.u1 - W / 2 - .055 : w.u0 + W / 2 + .055);
  const yHi = .160, yLo = .116, roofT = .018, ov = .008;
  const key = w.g * 100 + 82 + w.f;

  part("dressing", key, "set", () => {
    /* Plank base sill pad so logs sit dry and visibly proud of the slab (world y = 0.012). */
    B.box(c, -.004, d / 2, W + .012, .024, d + .004, { m: M.PLANK, c: "#6b5038", ao: .88 });
    /* Front corner posts and rear wall cleats + diagonal knee braces. */
    for (const q of [-1, 1]) {
      const px = c + q * (W / 2 - .010);
      B.box(px, .016, d - .008, .013, yLo - .016, .013, { ...oak, skip: "b" });
      B.box(px, .016, .006, .012, yHi - .016, .012, { ...oak, skip: "b" });
      B.bar([px, yLo - .030, d - .008], [px, yLo + .006, d * .45], .009, oak);
      /* Side rafter sloping from wall down to front plate. */
      B.bar([px, yHi, .004], [px, yLo, d + ov * .5], .011, oak);
    }
    /* Front eave plate. */
    B.box(c, yLo - .008, d - .008, W + .004, .012, .014, { ...oak, bottom: 1 });
    /* Solid sloped thatch lean-to roof with side/front fascia thickness. */
    const rx0 = c - W / 2 - .010, rx1 = c + W / 2 + .010, rz1 = d + ov;
    const roofM = { ...roof, m: roof.m || M.THATCH };
    B.poly([[rx0, yLo - .006 + roofT, rz1], [rx1, yLo - .006 + roofT, rz1], [rx1, yHi + roofT, 0], [rx0, yHi + roofT, 0]], { ...roofM, uv: [[0, 0], [W, 0], [W, .12], [0, .12]], ao: [.86, .86, 1, 1] });
    B.poly([[rx0, yLo - .006, rz1], [rx1, yLo - .006, rz1], [rx1, yLo - .006 + roofT, rz1], [rx0, yLo - .006 + roofT, rz1]], { ...roofM, c: tone(roof.c, .76), uv: [[0, 0], [W, 0], [W, roofT], [0, roofT]], ao: .8 });
    B.poly([[rx0, yHi, 0], [rx1, yHi, 0], [rx1, yLo - .006, rz1], [rx0, yLo - .006, rz1]], { ...oak, c: tone(oak.c, .72), ao: .55 });
    for (const q of [-1, 1]) {
      const X = q > 0 ? rx1 : rx0;
      const side = [[X, yLo - .006, rz1], [X, yHi, 0], [X, yHi + roofT, 0], [X, yLo - .006 + roofT, rz1]];
      B.poly(q > 0 ? side : [...side].reverse(), { ...roofM, c: tone(roof.c, .82), uv: [[0, 0], [.1, 0], [.1, roofT], [0, roofT]], ao: .82 });
    }
    /* Stacked split firewood logs (end grain facing outward). */
    const rows = [5, 4, 3], rLog = .0135, pitchX = .034, rowY = .023;
    const zBack = .012, zFront = d - .014;
    /* (firewood: nobody pays for it with the house) */ B.wares(() => { for (let row = 0; row < rows.length; row++) {
      const n = rows[row], ly = .020 + rLog + row * rowY;
      for (let i = 0; i < n; i++) {
        const lx = c + (i - (n - 1) / 2) * pitchX + (row % 2) * .002;
        const k = .88 + ((i * 7 + row * 13 + Math.abs(Math.round(seed * 10))) % 5) * .05;
        B.log([lx, ly, zBack], [lx, ly, zFront], rLog, { m: M.LOG, c: tone("#7a5838", k), end: "#c89e68", ao: .95 });
      }
    } });
  }, { w: .22 });
}

/* Grade-driven entrance details in wall-local coords (ground y = -0.05, door bottom y = 0, top y = DOOR.home.h).
   inset/u0/u1 keep all 1x1 projections strictly inside tile bounds (|x|, |z| <= 0.48). */
export function entranceHood(B, c, K, oak, l, size, style, part, key, inset = .1, u0 = -.4, u1 = .4) {
  const L0 = B.lod === 0, L1 = B.lod <= 1;
  const maxZ = size < 2 ? Math.max(.052, inset - .02) : .22;
  const dw = DOOR.home.w, dh = DOOR.home.h, up = dh - .235; /* up: the door these parts were first drawn for was so much lower */

  /* Lv 1: irregular flagstone stepping stones laid flat in front of the threshold. */
  if (l === 1 && L0) {
    part("dressing", key + .8, "set", () => {
      const stones = [
        [c - .040, .038, .060, .036, .12, "#9c927d"],
        [c + .046, .042, .054, .034, -.10, "#8d8470"],
        [c - .004, Math.min(.064, maxZ - .016), .078, .032, .04, "#a59b87"],
      ];
      for (const [sx, sz, sw, sd, ang, col] of stones) {
        if (sz + sd / 2 > maxZ + .004) continue;
        B.at(sx, -.05, sz, ang, () => {
          B.box(0, 0, 0, sw, .020, sd, { m: M.FLAG, c: col, ao: .9, taper: .004 });
        });
      }
    }, { w: .08 });
  }

  /* Lv 5: arched ashlar doorway surround with keystone and twin warm flanking lanterns. */
  if (l === 5 && L1) {
    part("joinery", key + .28, "set", () => {
      const stone = { m: M.ASHLAR, c: "#cfc3ab", ao: 1 };
      const trim = { m: M.ASHLAR, c: "#ded3bc", ao: 1 };
      const rIn = dw / 2 + .004, rOut = rIn + .026, yc = dh + .004 - rIn;
      const zF = .018, zB = -.006;
      /* Stone jamb pilasters. */
      for (const q of [-1, 1]) {
        B.box(c + q * (rIn + .013), 0, .006, .026, yc + .004, .026, { ...stone, skip: "nb" });
        B.box(c + q * (rIn + .013), yc - .008, .008, .034, .016, .030, { ...trim, skip: "n", bottom: 1 });
      }
      /* Segmented voussoir arch ring spanning over the doorway. */
      const segs = L0 ? 7 : 5;
      for (let i = 0; i < segs; i++) {
        const a0 = PI * i / segs, a1 = PI * (i + 1) / segs;
        const isKey = i === Math.floor(segs / 2);
        const ro = isKey ? rOut + .010 : rOut, zOut = isKey ? zF + .006 : zF;
        const x0i = c - Math.cos(a0) * rIn, y0i = yc + Math.sin(a0) * rIn;
        const x1i = c - Math.cos(a1) * rIn, y1i = yc + Math.sin(a1) * rIn;
        const x0o = c - Math.cos(a0) * ro, y0o = yc + Math.sin(a0) * ro;
        const x1o = c - Math.cos(a1) * ro, y1o = yc + Math.sin(a1) * ro;
        const col = isKey ? trim.c : tone(stone.c, i % 2 ? .95 : 1.04);
        /* Front face */
        B.poly([[x0i, y0i, zOut], [x1i, y1i, zOut], [x1o, y1o, zOut], [x0o, y0o, zOut]], { m: M.ASHLAR, c: col, ao: 1 });
        /* Outer & soffit faces */
        if (L0) {
          B.poly([[x0o, y0o, zOut], [x1o, y1o, zOut], [x1o, y1o, zB], [x0o, y0o, zB]], { m: M.ASHLAR, c: tone(col, .88), ao: .9 });
          B.poly([[x1i, y1i, zOut], [x0i, y0i, zOut], [x0i, y0i, zB], [x1i, y1i, zB]], { m: M.ASHLAR, c: tone(col, .76), ao: .7 });
        }
      }
      /* Recessed oak tympanum infill backing the upper arch behind the lintel. */
      if (L0) {
        const ty = [[c - rIn, yc, -.004], [c + rIn, yc, -.004], [c + rIn * .72, yc + rIn * .72, -.004], [c, yc + rIn, -.004], [c - rIn * .72, yc + rIn * .72, -.004]];
        B.poly(ty, { m: M.PLANK, c: "#3f2e20", ao: .72 });
      }
      /* Twin warm flanking lanterns on wrought-iron brackets. */
      if (L0) {
        for (const q of [-1, 1]) {
          const lx = c + q * (dw / 2 + .056);
          if (lx < u0 + .02 || lx > u1 - .02) continue;
          const lz = Math.min(.022, maxZ - .018);
          B.box(lx, .148 + up, lz, .022, .034, .022, { m: M.GLOW, c: "#ffcf7a", ao: 1 });
          B.box(lx, .182 + up, lz, .032, .009, .032, { m: M.METAL, c: "#38332f", ao: 1, bottom: 1 });
          B.box(lx, .142 + up, lz, .028, .006, .028, { m: M.METAL, c: "#38332f", ao: 1, bottom: 1 });
          B.box(lx, .189 + up, lz / 2, .006, .006, lz + .010, { m: M.METAL, c: "#38332f", ao: 1 });
          B.bar([lx, .122 + up, .004], [lx, .142 + up, lz], .005, { m: M.METAL, c: "#38332f", ao: 1 });
          B.light(lx, .155 + up, lz + .03, 1.6, .52);
        }
      }
    }, { w: .18 });
  }

  /* Lv 3-5 on 1-tile homes (size < 2): bracketed timber canopy hood + wrought-iron hanging lantern. */
  if (l >= 3 && size < 2 && L1) {
    part("dressing", key + .82, "set", () => {
      const W = Math.min(dw + .10, (u1 - u0) * .56);
      const d = Math.min(.074, maxZ);
      const yHi = (l === 5 ? .324 : .296) + up;
      const yLo = (l === 5 ? .284 : .248) + up;
      const roofT = .018, roofM = { ...K.roof, m: K.roof.m || M.TILE };
      /* Wall mounting plate and front eave beam. */
      B.box(c, yLo - .004, d - .008, W - .01, .013, .013, { ...oak, bottom: 1 });
      if (L0) {
        for (const q of [-1, 1]) {
          const bx = c + q * (W / 2 - .022);
          B.box(bx, .186 + up, .005, .013, yHi - .186 - up, .012, { ...oak, skip: "n" });
          B.bar([bx, .196 + up, .006], [bx, yLo - .002, d - .010], .011, oak);
          B.bar([bx, yHi - .004, .006], [bx, yLo + .004, d - .004], .010, oak);
        }
      }
      /* Sloped canopy hood roof in the building's roof material. */
      const x0 = c - W / 2, x1 = c + W / 2;
      B.poly([[x0, yLo + roofT, d], [x1, yLo + roofT, d], [x1, yHi + roofT, 0], [x0, yHi + roofT, 0]], { ...roofM, uv: [[0, 0], [W, 0], [W, .1], [0, .1]], ao: [.88, .88, 1, 1] });
      B.poly([[x0, yLo, d], [x1, yLo, d], [x1, yLo + roofT, d], [x0, yLo + roofT, d]], { ...roofM, c: tone(K.roof.c, .76), uv: [[0, 0], [W, 0], [W, roofT], [0, roofT]], ao: .8 });
      B.poly([[x0, yHi, 0], [x1, yHi, 0], [x1, yLo, d], [x0, yLo, d]], { ...oak, c: tone(oak.c, .7), ao: .58 });
      for (const q of [-1, 1]) {
        const X = q > 0 ? x1 : x0;
        const side = [[X, yLo, d], [X, yHi, 0], [X, yHi + roofT, 0], [X, yLo + roofT, d]];
        B.poly(q > 0 ? side : [...side].reverse(), { ...roofM, c: tone(K.roof.c, .82), uv: [[0, 0], [.1, 0], [.1, roofT], [0, roofT]], ao: .84 });
      }
      /* Hanging wrought-iron lantern beneath the hood (lv 3-4; lv 5 already has twin flanking lanterns). */
      if (L0 && l < 5) {
        const lx = c - W * .34, lz = d * .62;
        B.bar([lx, yLo, lz], [lx, yLo - .030, lz], .005, { m: M.METAL, c: "#38332f", ao: 1 });
        B.box(lx, yLo - .037, lz, .028, .007, .028, { m: M.METAL, c: "#38332f", ao: 1, bottom: 1 });
        B.box(lx, yLo - .067, lz, .020, .030, .020, { m: M.GLOW, c: "#ffcf7a", ao: 1 });
        B.box(lx, yLo - .072, lz, .026, .005, .026, { m: M.METAL, c: "#38332f", ao: 1, bottom: 1 });
        B.light(lx, yLo - .052, lz + .03, 1.5, .48);
      }
    }, { w: .16 });
  }

  /* Lv 3-5 on full-porch homes (size >= 2): enrich existing porch with stone plinths, balustrades, and bench. */
  if (size >= 2 && l >= 3 && L1) {
    const W = dw + .135, dz = .15, px = W * .44;
    part("dressing", key + .84, "set", () => {
      /* Ashlar stone plinths under the two porch posts. */
      for (const q of [-1, 1]) {
        B.box(c + q * px, -.05, dz, .042, .064, .042, { m: M.ASHLAR, c: "#b5aa95", ao: .92 });
        if (L0) {
          /* Side balustrades from house wall to porch post. */
          B.box(c + q * px, .064, dz / 2, .016, .012, dz - .014, { ...oak, bottom: 1 });
          B.box(c + q * px, .004, dz / 2, .014, .010, dz - .014, { ...oak, bottom: 1 });
          for (let i = 1; i <= 3; i++) {
            B.box(c + q * px, .014, dz * i / 4, .009, .050, .009, { ...oak, skip: "tb" });
          }
        }
      }
      if (L0) {
        /* Timber porch bench tucked against the -x side balustrade, clear of the doorway. */
        const bx = c - px + .022;
        B.box(bx, .022, .072, .034, .011, .092, { m: M.PLANK, c: tone(oak.c, 1.25), ao: 1, bottom: 1 });
        for (const gz of [.036, .108]) B.box(bx, -.05, gz, .028, .072, .012, { ...oak, skip: "b" });
        /* Hanging porch lantern inside ridge on lv 3-4. */
        if (l < 5) {
          B.bar([c, dh, .10], [c, .202 + up, .10], .005, { m: M.METAL, c: "#38332f", ao: 1 });
          B.box(c, .196 + up, .10, .028, .007, .028, { m: M.METAL, c: "#38332f", ao: 1, bottom: 1 });
          B.box(c, .166 + up, .10, .020, .030, .020, { m: M.GLOW, c: "#ffcf7a", ao: 1 });
          B.light(c, .182 + up, .12, 1.6, .5);
        }
      }
    }, { w: .14 });
  }

  /* Cottage Lv 5: timber rose-trellis entrance arch with faceted foliage/roses + low drystone kerb beds. */
  if (style === "cottage" && l === 5 && L0) {
    part("dressing", key + .88, "set", () => {
      const zArch = size >= 2 ? .185 : Math.min(.069, maxZ - .009);
      const span = size >= 2 ? dw / 2 + .09 : Math.min(dw / 2 + .06, (u1 - u0) * .33);
      const ySpring = (size >= 2 ? .250 : .225) + up, rArch = span;
      const postW = .015, wood = { m: M.PLANK, c: "#6b5038", ao: 1 };
      const greens = ["#4d7335", "#5f873f", "#43662d"];
      const roses = ["#d86c7e", "#e695a3", "#c94d63"];

      /* Trellis posts and cross lattice. */
      for (const q of [-1, 1]) {
        const px = c + q * span;
        B.box(px, -.05, zArch, postW, ySpring + .05, postW, { ...wood, skip: "b" });
        /* Side tie-back rails to the wall (1-tile) or porch post (multi-tile). */
        const zBack = size >= 2 ? .150 : .006;
        for (const ty of [.06, .16, .26, .36]) {
          if (ty < ySpring) B.bar([px, ty, zBack], [px, ty, zArch], .006, wood);
        }
      }
      /* Faceted semicircular trellis arch ribs. */
      const segs = 7;
      for (let i = 0; i < segs; i++) {
        const a0 = PI * i / segs, a1 = PI * (i + 1) / segs;
        const p0 = [c - Math.cos(a0) * rArch, ySpring + Math.sin(a0) * rArch * .68, zArch];
        const p1 = [c - Math.cos(a1) * rArch, ySpring + Math.sin(a1) * rArch * .68, zArch];
        B.bar(p0, p1, .012, wood);
        if (i > 0) {
          const am = (a0 + a1) / 2;
          const lx = c - Math.cos(am) * (rArch + .005), ly = ySpring + Math.sin(am) * rArch * .68 + .005;
          leafCluster(B, lx, ly, zArch + .006, .022, greens[i % 3], i * .7, 1);
          if (i % 2 === 1) leafCluster(B, lx + (i === 3 ? 0 : .005), ly + .006, zArch + .009, .014, roses[i % 3], i * 1.1, 0);
        }
      }
      /* Climbing foliage & rose blossoms up both posts (faceted clusters, no blobs). */
      for (const q of [-1, 1]) {
        const px = c + q * span;
        for (let k = 0; k < 7; k++) {
          const fy = .02 + k * .055;
          leafCluster(B, px - q * .006, fy, zArch + .005, .020, greens[(k + (q > 0 ? 1 : 0)) % 3], k * .9, 1);
          if (k > 0 && k % 2 === 1) leafCluster(B, px + q * .004, fy + .008, zArch + .008, .013, roses[(k + (q > 0 ? 2 : 0)) % 3], k * .5, 0);
        }
      }
      /* Low drystone kerb flower beds flanking the threshold. */
      for (const q of [-1, 1]) {
        const bx = c + q * (span + .078), bw = .115, bd = .048, bz = Math.min(.046, maxZ - bd / 2 - .004);
        if (bx - bw / 2 < u0 + .018 || bx + bw / 2 > u1 - .018) continue;
        B.box(bx, -.05, bz, bw, .042, bd, { m: M.RUBBLE, c: "#9c927f", ao: .9, skip: "b" });
        B.box(bx, -.008, bz, bw - .016, .008, bd - .016, { m: M.SOIL, c: "#5a4632", ao: .88 });
        for (let k = -1; k <= 1; k++) {
          leafCluster(B, bx + k * .028, .002, bz, .022, greens[(k + 2) % 3], k * .6, 1);
          if (k !== 0 || q > 0) leafCluster(B, bx + k * .028, .018, bz + .004, .013, roses[(k + 3 + (q > 0 ? 1 : 0)) % 3], k * 1.2, 0);
        }
      }
    }, { w: .18 });
  }
}

/* Cantilevered 3-facet oriel / bay window on carved oak corbel brackets with hipped roof cap.
   Called on cottage lv 5, house lv 4-5, townhouse lv 4-5, LOD 0 only. */
export function orielBay(B, w, K, oak, part, key, glass, opts = {}) {
  if (B.lod !== 0) return;
  const cx = opts.cx !== undefined ? opts.cx : (w.u0 + w.u1) / 2;
  const inset = opts.inset !== undefined ? opts.inset : .1;
  const eaveWall = !!opts.eaveWall;
  const style = opts.style || "house";
  const maxD = Math.max(.038, Math.min(.068, inset - .022));
  const d = opts.size >= 2 ? Math.min(.072, maxD + .012) : Math.min(.060, maxD);
  const ov = .012;
  /* Keep top strictly below dropping eaves on eaves walls; full height on gable walls. */
  const y0 = eaveWall ? WINDOW.home.y - .032 : WINDOW.home.up - .015;
  const H = eaveWall ? .150 : .185;
  const capH = eaveWall ? .038 : .060;
  const W = .162, Wf = .088, apronH = .030, corniceH = .015;
  const hWin = H - apronH - corniceH;
  const yWin = y0 + apronH, yTop = y0 + H;

  const P = [[-W / 2, 0], [-Wf / 2, d], [Wf / 2, d], [W / 2, 0]];
  const PR = [[-W / 2 - ov * .6, 0], [-Wf / 2 - ov * .5, d + ov], [Wf / 2 + ov * .5, d + ov], [W / 2 + ov * .6, 0]];
  const darkOak = { ...oak, c: tone(oak.c, .84) };
  const panel = { m: M.PLANK, c: tone(oak.c, 1.18), ao: 1 };
  const roofM = { ...K.roof, m: K.roof.m || (style === "cottage" ? M.THATCH : M.SLATE) };

  part("joinery", key + .65, "set", () => {
    B.at(cx, 0, 0, 0, () => {
      /* Carved oak corbel brackets supporting the cantilevered sill. */
      for (const q of [-1, 1]) {
        const bx = q * Wf * .44;
        B.bar([bx, y0 - .058, .002], [bx, y0 - .006, d - .008], .012, darkOak);
        B.box(bx, y0 - .062, .006, .016, .018, .012, { ...darkOak, skip: "n" });
      }
      /* Underside soffit slab closing the bay bottom. */
      B.poly([[P[0][0], y0, P[0][1]], [P[3][0], y0, P[3][1]], [P[2][0], y0, P[2][1]], [P[1][0], y0, P[1][1]]], { ...darkOak, ao: .55 });

      /* 3-facet apron, glazed window panes with win IDs, mullions, and cornice. */
      for (let i = 0; i < 3; i++) {
        const [x0, z0] = P[i], [x1, z1] = P[i + 1];
        const seg = Math.hypot(x1 - x0, z1 - z0);
        const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        const yaw = Math.atan2(x1 - x0, z1 - z0) - HP;
        B.at(mx, 0, mz, yaw, () => {
          /* Timber apron dado with recessed frame. */
          B.box(0, y0, -.004, seg + .004, apronH, .010, { ...panel, skip: "n" });
          B.box(0, y0 + apronH - .006, .003, seg + .012, .010, .012, { ...darkOak, skip: "n", bottom: 1 });
          /* Corner vertical post/mullion. */
          B.box(-seg / 2, y0, .001, .012, H, .012, { ...darkOak, skip: "ntb" });
          if (i === 2) B.box(seg / 2, y0, .001, .012, H, .012, { ...darkOak, skip: "ntb" });
          /* Glazed pane using caller's glass helper so win id is registered cleanly. */
          const gw = Math.max(.024, seg - .016);
          glass(0, yWin + .004, gw, hWin - .006, .001);
          /* Lead/oak mullions and transom bar. */
          B.box(0, yWin + hWin * .60, .003, gw, .006, .006, { ...darkOak, skip: "n" });
          if (i === 1) B.box(0, yWin + .004, .003, .006, hWin - .006, .006, { ...darkOak, skip: "n" });
          /* Upper frieze/cornice band. */
          B.box(0, yTop - corniceH, .002, seg + .010, corniceH, .014, { ...darkOak, skip: "n", bottom: 1 });
        });
      }

      /* Hipped K.roof cap sloping back cleanly to the wall face. */
      const rx = Wf * .28, yPeak = yTop + capH;
      const apex = [[-rx, yPeak, 0], [rx, yPeak, 0]];
      const f0 = [[PR[0][0], yTop, PR[0][1]], [PR[1][0], yTop, PR[1][1]], apex[0]];
      const f1 = [[PR[1][0], yTop, PR[1][1]], [PR[2][0], yTop, PR[2][1]], apex[1], apex[0]];
      const f2 = [[PR[2][0], yTop, PR[2][1]], [PR[3][0], yTop, PR[3][1]], apex[1]];
      B.poly(f0, { ...roofM, uv: [[0, 0], [.08, 0], [.04, .08]], ao: [.88, .9, 1] });
      B.poly(f1, { ...roofM, uv: [[0, 0], [.12, 0], [.09, .08], [.03, .08]], ao: [.9, .9, 1, 1] });
      B.poly(f2, { ...roofM, uv: [[0, 0], [.08, 0], [.04, .08]], ao: [.9, .88, 1] });
      /* Eave fascia underside lip along all 3 cap facets. */
      for (let i = 0; i < 3; i++) {
        const [x0, z0] = PR[i], [x1, z1] = PR[i + 1];
        B.poly([[x0, yTop - .008, z0], [x1, yTop - .008, z1], [x1, yTop, z1], [x0, yTop, z0]], { ...darkOak, ao: .75 });
      }
    });
  }, { w: .18 });
}

/* Single crisp pitched roof dormer for upgraded 1-3 tile cottages/houses (l >= 3, size < 4).
   Never called when l <= 2, preserving mythos-fort-homes.test.mjs EARNS checks. */
export function singleDormer(B, r, K, oak, plaster, glass, part, solved, opts = {}) {
  if (B.lod > 1) return;
  const L0 = B.lod === 0, ax = r.g.axis, m = r.rise / r.half;
  const door = opts.door || null, l = opts.l || 3;
  const a = (r.a0 + r.a1) / 2;
  const zf = Math.min(r.half * .62, r.half - .13);
  if (zf < .12) return;
  /* Prefer the slope facing the front door; fall back to opposite slope if blocked. */
  const pref = door ? (ax ? (door.f === 1 ? 1 : door.f === 3 ? -1 : 1) : (door.f === 0 ? 1 : door.f === 2 ? -1 : 1)) : 1;
  let picked = 0;
  for (const s of [pref, -pref]) {
    const y = r.y + r.rise * (1 - zf / r.half);
    const [xa, za] = ax ? [r.mid + s * zf, a - .13] : [a - .13, r.mid + s * zf];
    const [xb, zb] = ax ? [r.mid + s * zf, a + .13] : [a + .13, r.mid + s * zf];
    if (!solved.hidden(r, xa, za, y) && !solved.hidden(r, xb, zb, y)) { picked = s; break; }
  }
  if (!picked) return;
  const s = picked;
  const y = r.y + r.rise * (1 - zf / r.half);
  const w = .185, h = .135, g = .095, y0 = y - .01, yE = y0 + h, yR = yE + g;
  if (yR > r.y + r.rise + .02) return;
  const back = (Y) => (r.y + r.rise - Y) / m;
  const zE = Math.max(.02, back(yE)), zR = Math.max(0, back(yR)), o = .028;
  const yaw = ax ? (s > 0 ? HP : -HP) : (s > 0 ? 0 : PI);
  const [cx, cz] = ax ? [r.mid, a] : [a, r.mid];

  B.at(cx, 0, cz, yaw, () => {
    part("roof", r.g.n * 100 + 49, "drop", () => {
      /* Front gable wall face. */
      B.poly([[-w / 2, y0, zf], [w / 2, y0, zf], [w / 2, yE, zf], [0, yR - .010, zf], [-w / 2, yE, zf]], {
        ...(K.solid && !K.quoin ? K.solid : plaster),
        uv: [[0, 0], [w, 0], [w, h], [w / 2, h + g], [0, h]],
        ao: 1,
      });
      /* Cheek walls, pitched roof slopes, and bargeboards. */
      for (const q of [-1, 1]) {
        const P = [[q * w / 2, y0, zf], [q * w / 2, yE, zE], [q * w / 2, yE, zf]];
        B.poly(q > 0 ? P : [...P].reverse(), { ...plaster, uv: [[0, 0], [.2, .1], [0, .1]], ao: .85 });
        const dx = q * (w / 2 + o), dy = yE - o * g / (w / 2);
        const F = [[dx, dy, zf + o], [dx, dy, zE - .01], [0, yR, zR - .01], [0, yR, zf + o]].map((v) => [v[0], v[1] + .012, v[2]]);
        B.poly(q > 0 ? F : [...F].reverse(), { ...K.roof, uv: [[0, 0], [.28, 0], [.28, .15], [0, .15]], ao: 1 });
        if (L0) {
          B.box(q * (w / 2 - .009), y0, zf, .016, h, .015, { ...oak, skip: "ntb" });
          const V = [[dx, dy - .014, zf + o], [0, yR - .016, zf + o], [0, yR + .012, zf + o], [dx, dy + .013, zf + o]];
          B.poly(q > 0 ? [...V].reverse() : V, { ...oak });
        }
      }
      /* Dormer ridge cap & trim + window glazing/mullions. */
      if (L0) {
        B.box(0, yE - .010, zf, w, .013, .015, { ...oak, skip: "n" });
        B.box(0, y0 + .016, zf, w * .82, .012, .022, { ...oak, skip: "n", bottom: 1 });
        B.box(0, yR + .004, (zf + o + zR) / 2, .022, .014, zf + o - zR + .01, { ...K.roof, c: tone(K.roof.c, .84), ao: 1 });
        if (l === 5) B.box(0, yR - .008, zf + o + .002, .012, .062, .012, { ...oak, taper: .003 });
      }
      glass(0, y0 + .030, w * .56, h - .050, zf + .003);
      if (L0) {
        B.box(0, y0 + .030, zf + .004, .006, h - .050, .006, { ...oak, skip: "n" });
        B.box(0, y0 + .030 + (h - .050) * .60, zf + .004, w * .56, .006, .006, { ...oak, skip: "n" });
      }
    });
  });
}
