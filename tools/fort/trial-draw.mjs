/* A floor of a trial house (trial-plan.mjs) with its furniture, drawn with the game's own pieces, to look at. Floors, walls and stairs are only sketched here; the furniture is what the layer set down (furnish.js) and inside.js draws. Nothing of the game imports this.
     drawFloor(B, plan, f)   the rooms of floor f into the mesh B; returns what was set down, room by room */
import { furnish, roomsOf, seatsOf, wallsOf } from "../../pillars/mythos/fort/js/furnish.js"; import { drawSet, HEAD } from "../../pillars/mythos/fort/js/inside.js"; import { MAT as M } from "../../pillars/mythos/fort/js/build.js";
export function drawFloor(B, plan, f, { y = 0, cx = 0, cz = 0, bare = false } = {}) {
  const rooms = roomsOf(plan).filter((r) => r.f === f), out = [];
  B.at(-cx, 0, -cz, 0, () => { for (const r of rooms) {
    const k = plan.size; for (const [i, j] of r.cells) B.box((i + .5) * k, y - .012, (j + .5) * k, k, .0125, k, { m: f ? M.PLANK : M.FLAG, c: f ? "#9a7650" : "#a59a86", ao: 1 });
    wallsOf(r.outline).forEach((e, i) => { const own = r.outer?.[i] !== false, t = own ? .042 : .012, D = r.doors.filter((d) => Math.abs((d.x - e.p[0]) * e.nx + (d.z - e.p[1]) * e.nz) < .02 && d.nx * e.nx + d.nz * e.nz > .9).map((d) => (d.x - e.p[0]) * e.tx + (d.z - e.p[1]) * e.tz).filter((u) => u > 0 && u < e.L).sort((a, b) => a - b), a = Math.atan2(e.nx, e.nz); let u = -t; const seg = (p, q) => { if (q - p > .01) B.at(e.p[0] + e.tx * (p + q) / 2 - e.nx * t / 2, y, e.p[1] + e.tz * (p + q) / 2 - e.nz * t / 2, a, () => B.box(0, 0, 0, q - p, HEAD, t, { m: own ? M.PLASTER : M.PLANK, c: own ? "#e6dabd" : "#8d6a45", top: { m: own ? M.RUBBLE : M.PLANK, c: own ? "#8d8270" : "#5b412b" } })); }; for (const d of D) { seg(u, d - .085); u = d + .085; } seg(u, e.L + t); });
    const S = r.stairs.map((s) => ({ what: s.down ? "well" : "stairs", x: s.x, z: s.z, a: s.a })), got = furnish(r); out.push({ room: r, ...got }); drawSet(B, bare ? S : [...S, ...got.set], y, r.seed % 97, seatsOf);
    const [x, z] = r.outline.reduce(([a, b], p) => [a + p[0] / r.outline.length, b + p[1] / r.outline.length], [0, 0]); B.light(x, y + .19, z, 1.6, .42, .1);
  } }); return out;
}
