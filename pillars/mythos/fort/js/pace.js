/* The walk, for "Test the speed on this phone" (main.js, bench): the test went over the land from above and never into the street, where Joseph found it slowest (30 Dec 2026: first person is "laggy as shit"). Now it also goes along a street and in at a door,
   by the same ways as his thumb would, and puts Lord Joseph back where he was.
   o: { R realm, walk() goes down into the street, stroll() the walk that is on, rooms(b) has it rooms, leg(name, ms, each) times the pictures for so long, wait(ms) } */
const hyp = Math.hypot, LIKED = ["tavern", "inn", "manor", "townhouse", "bakery", "house", "cottage"];
/* the house he goes to: a tavern before a cottage, and the nearest of them; finished, with rooms, and with room before its door */
export function doorFor(R, rooms, x, y) {
  let best = null, bd = 1e9; for (const b of R.w.town()) { const i = LIKED.indexOf(b.type); if (i < 0 || R.works && R.works[b.id] || !rooms(b)) continue; const d = i * 40 + hyp(b.x - x, b.y - y); if (d >= bd) continue; const [dx, dy] = R.door(b), f = b.foot, cx = b.x - (f ? f[0] : 0) + (f ? f[2] : 1) / 2, cy = b.y - (f ? f[1] : 0) + (f ? f[3] : 1) / 2, n = hyp(dx - cx, dy - cy) || 1, u = [(dx - cx) / n, (dy - cy) / n], from = [dx + u[0] * .9, dy + u[1] * .9], q = R.q(...from); if (q < 0 || !R.open(q, 0)) continue; bd = d; best = { b, from, u }; }
  return best;
}
export async function walkLegs(o) {
  const { R } = o, m = R.hero && R.hero.m; if (!m || R.hero.away || m.hp <= 0) return; const was = [m.x, m.y], put = (x, y) => { Object.assign(m, { x, y, px: x, py: y, rx: x, ry: y, path: null }); }, t = doorFor(R, o.rooms, m.x, m.y); if (t) put(...t.from);
  await o.walk(); const T = o.stroll(); if (!T) { put(...was); return; }
  try {
    const E = T.E, yaw = t ? Math.atan2(-t.u[0], -t.u[1]) + Math.PI : E.yaw, side = yaw + Math.PI / 2; E.yaw = side; await o.wait(1600); let last = performance.now();
    await o.leg("Walking, street", 3000, (s) => { const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now; E.yaw += dt * 1.6 * Math.sin(s * 2.1); T.free = 1; T.push = [0, .9]; });
    if (t && o.stroll() === T) { T.push = [0, 0]; put(...t.from); E.yaw = yaw; await o.wait(900); await o.leg("Walking, through a door", 3600, () => { T.free = 1; T.push = [0, .9]; }); }
  } finally { T.push = [0, 0]; if (o.stroll() === T) T.leave(); put(...was); }
}
