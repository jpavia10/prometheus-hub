/* Every model at every level: what is still drawn with no material on it (Joseph, 23 Dec 2026, on a chimney and the ridge of a roof: "Stuff like that is unacceptable, especially when the roof has that much
   detail on it"). node tools/fort/bare.mjs [least area]. Dark openings, where one looks into a building, are meant to be bare. */
import { fileURLToPath, pathToFileURL } from "node:url"; import path from "node:path";
const J = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../pillars/mythos/fort/js"), at = (f) => import(pathToFileURL(path.join(J, f)).href);
export async function bare(least = .05) {
  const { Mesh } = await at("build.js"), { MODELS, PARTS } = await at("models.js"), { home } = await at("homes.js"), { SIZED } = await at("plan.js"), worst = new Map();
  const look = (n, B) => { const by = new Map(), p = (i) => B.p.slice(i * 3, i * 3 + 3); for (let i = 0; i < B.idx.length; i += 3) { const a = B.idx[i]; if (B.m[a * 4] !== 0) continue; const [r, g, b] = B.c.slice(a * 4, a * 4 + 3); if (r * .3 + g * .59 + b * .11 < 34) continue; const P = p(a), u = p(B.idx[i + 1]).map((v, k) => v - P[k]), v = p(B.idx[i + 2]).map((q, k) => q - P[k]), s = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2, c = "#" + [r, g, b].map((q) => q.toString(16).padStart(2, "0")).join(""); by.set(c, (by.get(c) || 0) + s); } for (const [c, s] of by) { const k = n.split(":")[0] + " " + c; if (s > least && s > (worst.get(k) || [0])[0]) worst.set(k, [s, n]); } };
  for (const n in MODELS) for (const l of [1, 3, 5]) { const B = new Mesh(0); MODELS[n](B, l); look(n + ":" + l, B); }
  for (const [t, p] of SIZED) for (const l of [1, 3, 5]) { const B = new Mesh(0); home(B, p, l, 0, false, [0, 0], t); look("home " + t + ":" + l, B); }
  for (const n in PARTS) if (n !== "slab") for (const l of [1, 3, 5]) { const B = new Mesh(0); PARTS[n](B, l); look("part " + n + ":" + l, B); }
  return [...worst].map(([k, [s, n]]) => `${n} ${k.split(" ").pop()} ${s.toFixed(3)}`).sort((a, b) => b.split(" ").pop() - a.split(" ").pop());
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const L = await bare(+(process.argv[2] || .05)); console.log(L.length ? L.join("\n") : "nothing bare"); }
