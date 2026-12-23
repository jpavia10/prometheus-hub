/* Working out a building site off the screen's own thread: a keep is ten thousand pieces, and the picture must not stop while they are counted (sites.js asks) */
import { plot, pack } from "./site.js";
self.onmessage = (e) => { const { n, now, was, secs, shut } = e.data, S = new Set(shut); try { const [m, move] = pack(plot(now, was, secs, (x, y) => !S.has(x + "," + y))); self.postMessage({ n, m }, move); } catch (err) { self.postMessage({ n, bad: String(err && err.message || err) }); } };
