/* Working out a building site off the screen's own thread: a keep is ten thousand pieces, and the picture must not stop while they are counted (sites.js asks). The builders' day, who walks where and when, is worked out here
   too: for a keep it took a whole second (homework FD-15) */
import { plot, pack, dayOf, lend } from "./site.js"; import { waysOf } from "./sitekit.js"; const jobs = new Map();
/* one builder after another. J: the job; k: how many they are */
const days = (n, J, k) => { if (k) self.postMessage({ n, k, days: Array.from({ length: k }, (_, i) => dayOf(J, i, k)) }); };
self.onmessage = (e) => { const { n, now, was, secs, shut, hands, gone, by } = e.data; if (gone) { jobs.delete(n); return; } if (!shut) { const J = jobs.get(n); if (J) days(n, J, hands); return; }
  const S = new Set(shut); try { const J = plot(now, was, secs, (x, y) => !S.has(x + "," + y), by), keep = { pace: J.pace, cues: J.cues, lifts: J.lifts, yard: J.yard, secs: J.secs, inside: J.inside, stage: J.stage, span: J.span, near: J.near, climb: J.climb }; lend(keep, J); jobs.set(n, keep); const [m, move] = pack(J), g = waysOf(keep), B = g.B.slice(); m.grid = [g.x, g.z, g.w, g.d, B]; move.push(B.buffer); self.postMessage({ n, m }, move); days(n, keep, hands); } catch (err) { self.postMessage({ n, bad: String(err && err.message || err) }); } };
