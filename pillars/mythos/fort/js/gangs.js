/* Who builds what, and when: the work of a site cut into turns (Joseph, 31 Dec 2026, asked whether building should take longer so that somebody carries and sets every piece: "Yes for all buildings though").
   Before, every part had its moment first and people were fitted in afterwards; two parts in three went up with nobody near. Here it is the other way round. The account says when which material is used up (raising.js), and so how long each spell of work is: the footing, the walls
   of a storey, the rafters. A spell is cut into turns: as many as the builders can walk to the stack for and back again in that time. A turn is one stretch of wall, one man, and its parts move only while he stands at it.
     turns({ ... })   sets in0 / in1 (or out0 / out1) of every part, and gives [{ parts, a, b, gone, name }], in order
   Nothing here knows how anything looks. site.js draws it, and works out the builders' ways to fit (dayOf) */
/* How long a building takes (Joseph, 31 Dec 2026, asked whether it should take longer so that somebody carries and sets every piece: "Yes for all buildings though"). T: what it took before. A small one takes three and a half times as long, so a cottage about a minute; what goes beyond a minute of the old
   time takes not quite twice as long, so that the largest is done in a quarter of an hour. brisk() is the same turned round */
export const unhurried = (T) => (T <= 60 ? T * 3.5 : 210 + (T - 60) * 1.9), brisk = (T) => (T <= 210 ? T / 3.5 : 60 + (T - 210) / 1.9);
/* the least he works at one place once he is there, and what taking a piece up and setting it down cost him, in seconds; how fast he walks, in tiles a second; how long a stretch of wall one man has before him, in tiles */
export const STAY = 2.8, HANDLE = 2.4, WALK = 1.10, STRETCH = 1.15;
/* work that rises course by course wherever somebody stands. Of all other kinds (posts, then braces, then the plate on top of them) a kind is done all round before the next begins */
const COURSES = new Set(["ground", "footing", "stakes", "wattle", "panels", "roof", "chimney", "dressing", "joinery"]);

/* parts: in order, with the moment each was to begin (key). stop: when the last of them has to be done. side(t): { x, z, arc } the spot on the wall it belongs to, and how far round the house that is. course(t): which layer it is in. toil(t): how much work. trip(x, z, y): seconds from there to the stack and back.
   Everything in and out is in parts of the whole job, secs long */
/* Small spells get the time to walk to them: a ridge, the doors, the ground that is leveled at first. They take it from the longer ones beside them, but none goes past a moment the account has fixed (fixed: when the stone is used up and the timber begins). least: how long a spell has to be, in parts of the job */
export function breathe({ parts, key, stop, spell, least, fixed = [] }) {
  const S = []; for (const t of parts) { const s = S.at(-1); if (s && t.how !== "tackle" && s.L[0].how !== "tackle" && s.L[0].g === t.g && spell(s.L[0]) === spell(t)) s.L.push(t); else S.push({ L: [t], a: t[key] }); } S.forEach((s, i) => { s.b = i + 1 < S.length ? S[i + 1].a : stop; s.w = Math.max(1e-7, s.b - s.a); s.hold = s.L[0].how === "tackle"; s.min = s.hold ? s.w : least(s.L); });
  for (let i = 0, j; i < S.length; i = j) { for (j = i + 1; j < S.length && !fixed.some((f) => Math.abs(S[j].a - f) < .004); j++); const G = S.slice(i, j), A = G[0].a, W = G.at(-1).b - A; let free = new Set(G), left = W; /* whoever has less than he needs gets it, as long as there is enough */ for (const q of G) if (q.hold) { q.to = q.w; free.delete(q); left -= q.w; } const all = [...free].reduce((s, q) => s + q.min, 0), k = Math.min(1, left * .96 / Math.max(1e-9, all)); for (let again = true; again;) { again = false; const sum = [...free].reduce((s, q) => s + q.w, 0); for (const q of free) if (q.w / sum * left < q.min * k - 1e-9) { q.to = q.min * k; free.delete(q); left -= q.to; again = true; break; } } { const sum = [...free].reduce((s, q) => s + q.w, 0); for (const q of free) q.to = q.w / sum * left; } let at = A; for (const q of G) { for (const t of q.L) { const d = t.how === "tackle" ? t[key === "in0" ? "in1" : "out1"] - t[key] : 0, n = at + (t[key] - q.a) / q.w * q.to; if (d) t[key === "in0" ? "in1" : "out1"] = n + d; t[key] = n; } at += q.to; } }
}
/* what most of a turn is */ const most = (T, name, toil) => { const W = new Map(); for (const t of T) { const n = name(t); W.set(n, (W.get(n) || 0) + toil(t)); } return [...W].sort((a, b) => b[1] - a[1])[0][0]; };
export function turns({ parts, key, end, stop, gone, name, spell, course, toil, side, trip, take, secs, men, out = [] }) {
  for (let i = 0, j; i < parts.length; i = j) {
    /* a spell: one kind of work in one building of a group (a house), or all of a building that goes up in bands of height, whatever is at that height together (a workshop, a keep: crafted.js). A plate on the tackle is one of its own: the two at the ropes see to it */
    const t0 = parts[i], kind = name(t0), lone = t0.how === "tackle"; for (j = i + 1; j < parts.length && !lone; j++) if (parts[j].g !== t0.g || spell(parts[j]) !== spell(t0) || parts[j].how === "tackle") break;
    const A = t0[key], B = Math.max(A + 1e-6, j < parts.length ? parts[j][key] : stop); if (lone) { t0[end] = B; out.push({ parts: [t0], a: A, b: B, from: A, to: B, gone, name: kind, lone: 1 }); continue; }
    /* its layers, each with the time the account gives it */ const layers = []; for (let k = i; k < j; k++) { const c = course(parts[k]), l = layers.at(-1); if (l && l.c === c) l.L.push(parts[k]); else layers.push({ c, L: [parts[k]], a: parts[k][key] }); } layers.forEach((l, k) => { l.b = k + 1 < layers.length ? layers[k + 1].a : B; });
    const rises = t0.tier !== undefined || COURSES.has(kind) || t0.how === "lay" || t0.how === "cob", P = new Map(parts.slice(i, j).map((t) => [t, side(t)])), want = (L) => { const S = new Set(); for (const t of L) { const p = P.get(t); S.add(Math.round(p.x / STRETCH) + "," + Math.round(p.z / STRETCH)); } return S.size; };
    /* how long a turn is here: there and back, and a while at it */ let way = 0; for (const t of P.keys()) { const p = P.get(t); way += trip(p.x, p.z, t.y); } way /= P.size; const turn = (way + HANDLE + STAY) / secs, can = (w) => men * w / turn;
    /* layers that go together, until there is time for everybody to fetch something for it */ const bands = []; let band = null; for (const l of layers) { if (!band) bands.push(band = { L: [], K: [], a: l.a }); band.L.push(...l.L); band.K.push(l); band.b = l.b; if (can(band.b - band.a) >= (rises ? want(band.L) : 1)) band = null; }
    if (band && bands.length > 1 && can(band.b - band.a) < .6) { const last = bands.pop(), p = bands.at(-1); p.L.push(...last.L); p.K.push(...last.K); p.b = last.b; }
    for (const { L, K, a, b } of bands) {
      const w = b - a, need = want(L), few = Math.max(1, Math.min(men, need, L.length, Math.round(can(w)))), n = Math.max(few, Math.min(L.length, Math.floor(can(w)))), once = n <= men, long = once ? w : men * w / (n - 1 + men);
      /* round the house, and cut where as much work is done */ const S = [...L].sort((p, q) => P.get(p).arc - P.get(q).arc || p[key] - q[key]), all = S.reduce((s, t) => s + toil(t), 0), cut = Array.from({ length: n }, () => []); { let s = 0; for (const t of S) { const k = Math.min(n - 1, Math.floor((s + toil(t) / 2) / all * n)); cut[k].push(t); s += toil(t); } }
      const rank = new Map(); K.forEach((l, k) => { for (const t of l.L) rank.set(t, k); });
      cut.forEach((T, k) => {
        if (!T.length) return; const q = T.reduce((m, t) => { const p = P.get(t); m[0] += p.x / T.length; m[1] += p.z / T.length; m[2] += t.y / T.length; return m; }, [0, 0, 0]), /* two or three of them one after the other, not all at once: while one fetches another builds */ s0 = once ? a : a + (w - long) * k / (n - 1), s1 = once ? a + w * (k + 1) / n : s0 + long, his = Math.min(s1 - a, once ? Math.max(w / n, men * w / n - (trip(...q) + HANDLE) / secs) : Math.max(STAY / secs, long - (trip(...q) + HANDLE) / secs)), from = s1 - his;
        T.sort((p, r) => rank.get(p) - rank.get(r) || p[key] - r[key]);
        /* what stands on something else waits for it, all round */ const lay = (Q, x0, x1) => { const sum = Q.reduce((s, t) => s + toil(t), 0); let s = 0; for (const t of Q) { const d = Math.min(take(t), (x1 - x0) * .6), at = x0 + (x1 - x0 - d) * s / sum; t.to = [at, Math.min(x1, Math.max(at + d, x0 + (x1 - x0) * (s + toil(t)) / sum))]; s += toil(t); } };
        if (rises || K.length < 2) lay(T, from, s1); else { const gone_ = K.reduce((o, l) => { const s = l.L.reduce((s, t) => s + toil(t), 0); o.push([o.at(-1)?.[1] ?? 0, (o.at(-1)?.[1] ?? 0) + s]); return o; }, []), full = gone_.at(-1)[1]; K.forEach((l, m) => { const Q = T.filter((t) => rank.get(t) === m); if (Q.length) lay(Q, from + his * gone_[m][0] / full, from + his * gone_[m][1] / full); }); }
        { const n = t0.tier === undefined ? kind : most(T, name, toil); out.push({ parts: T, a: from, b: s1, from: a, to: b, gone, name: n, chief: T.find((t) => name(t) === n) || T[0] }); }
      });
    }
  }
  for (const g of out) if (g.gone === gone) for (const t of g.parts) if (t.to) { [t[key], t[end]] = t.to; delete t.to; }
  return out;
}
