/* Forge signature: the crucibles. One per AI, filled with molten metal to its open homework (withdrawn and delivered tasks are not
   counted), all on one scale; a white line marks its floor, the load the owner set for it (Gemini has none since 7 Dec 2026); embers rise for every task to
   do; a cracked rim when it is on probation. 2026-11-24 (owner: "Is this accurate?"): the metal used to show the average score, so an
   AI with 2 tasks looked as full as one with 60; scores are in the Scores tab and the tiles. */
/* 2026-12-12, design first (docs/strategy/DESIGN-FIRST.md), a lab view behind ?lab=commissions: "The commissions". The crucibles
   measure how much homework each AI holds, which rewards volume; the directive says stop confusing activity with progress. This view
   shows the few commissions that matter instead: one anvil each, the piece on it as hot as the work is far along (in the fire,
   delivered and on review, accepted), with who is making it, for which flagship, and when. Astra's redesign is Joseph's own
   commission and has no task, so it is drawn from here. The crucibles stay the default until Joseph approves this. */
(function () {
  const I = PK.ink;
  const DEFAULT_LAB = false;   /* main: the crucibles stay the default; branch lab/forge-commissions sets true for its screenshots */
  const LAB = DEFAULT_LAB || /[?&]lab=commissions\b/.test(location.search);
  const SHORT = { "HEA-GEM-50": "The arrival", "HEA-GEM-41": "Hearth 3D, round 3", "HEA-GEM-42": "The floor cutaways", "HUB-CAR-01": "One atmosphere",
    "FDY-CAR-01": "The Foundry lab", "HUB-GPT-18": "Design critic", "HUB-MUS-16": "The first ten seconds", "MID-MUS-07": "Midas's signature brief" };
  const FLAG = { hub: "Hub", hearth: "Hearth", athenaeum: "Athenaeum", foundry: "Foundry", forge: "Forge", midas: "Midas", titan: "Titan" };
  const HEAT = { fire: "#ff6a2b", review: "#ffd27a", done: "#fff3d8", late: "#ff3d4f", owner: "#ffb35c" };
  const short = (t) => SHORT[t.id] || (t.title || "").split(/[:(]/)[0].replace(/^[A-Z][a-z]+ (Hub|3D)?\s*/, "").trim().slice(0, 28) || t.id;
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const day = (d) => d ? MON[+d.slice(5, 7) - 1] + " " + (+d.slice(8, 10)) : "";
  function pieces(D) {
    const today = I.today();
    const L = D.tasks.filter((t) => t.class === "X" && !["withdrawn", "suspended"].includes(t.status)).map((t) => {
      const st = t.status === "done" ? "done" : t.status === "delivered" ? "review" : (t.due && t.due < today ? "late" : "fire");
      return { id: t.id, ai: t.ai, name: short(t), flag: FLAG[t.pid] || t.where || "", st, due: t.due, note: st === "done" ? "accepted" : st === "review" ? "delivered, on review" : st === "late" ? "late, due " + day(t.due) : "due " + day(t.due) };
    });
    L.sort((a, b) => ({ review: 0, late: 1, fire: 2, done: 3 })[a.st] - ({ review: 0, late: 1, fire: 2, done: 3 })[b.st] || String(a.due).localeCompare(String(b.due)));
    L.unshift({ id: "astra", ai: "Astra", name: "The flagship redesign", flag: "Hub", st: "owner", note: "Joseph's own commission" });
    return L;
  }
  function anvil(g, cx, by, s, edge) {   /* a forge anvil in silhouette: horn to the left, heel to the right, waist, foot */
    g.beginPath();
    g.moveTo(cx - 46 * s, by - 34 * s); g.quadraticCurveTo(cx - 30 * s, by - 30 * s, cx - 22 * s, by - 26 * s);
    g.lineTo(cx - 22 * s, by - 40 * s); g.lineTo(cx + 34 * s, by - 40 * s); g.lineTo(cx + 34 * s, by - 28 * s); g.lineTo(cx + 18 * s, by - 24 * s);
    g.quadraticCurveTo(cx + 10 * s, by - 16 * s, cx + 14 * s, by - 8 * s); g.lineTo(cx + 26 * s, by - 2 * s); g.lineTo(cx + 26 * s, by);
    g.lineTo(cx - 24 * s, by); g.lineTo(cx - 24 * s, by - 2 * s); g.lineTo(cx - 12 * s, by - 8 * s); g.quadraticCurveTo(cx - 8 * s, by - 16 * s, cx - 14 * s, by - 24 * s);
    g.quadraticCurveTo(cx - 36 * s, by - 26 * s, cx - 46 * s, by - 34 * s); g.closePath();
    const m = g.createLinearGradient(0, by - 40 * s, 0, by); m.addColorStop(0, "#2a2f3a"); m.addColorStop(0.12, "#1a1d25"); m.addColorStop(1, "#0b0c10");
    g.fillStyle = m; g.fill(); g.strokeStyle = I.rgba(edge, 0.35); g.lineWidth = 1; g.stroke();
    I.line(g, cx - 22 * s, by - 40 * s, cx + 34 * s, by - 40 * s, edge, 1.2, 0.55);   /* the face catches the light of the piece */
  }
  const COMMISSIONS = {
    label: "The commissions: one anvil for each piece of work that matters, as hot as it is far along. Tap one for the AI making it.",
    data() { const D = window.FORGE ? FORGE.data() : null; if (!D || !D.tasks.length) return null; const L = pieces(D); return { D, L, susp: D.tasks.filter((t) => t.status === "suspended").length }; },
    readouts(X) { const fire = X.L.filter((p) => p.st === "fire" || p.st === "late" || p.st === "owner").length, rev = X.L.filter((p) => p.st === "review").length;
      return [{ v: fire, k: "In the fire" }, { v: rev, k: rev ? "Delivered, on review" : "Nothing waiting on review" }, { v: X.susp, k: "Suspended, kept for later" }]; },
    layout(S, n) {   /* wide: rows of up to four anvils; narrow (a phone): one commission per line, anvil left and words right, so nothing overlaps */
      const out = [];
      if (S.w < 620) { const rh = S.h / n, sc = Math.min(0.85, (rh * 0.78) / 48);
        for (let i = 0; i < n; i++) out.push({ list: true, cx: 30 + 46 * sc, by: rh * i + rh * 0.5 + 22 * sc, ty: rh * i + rh * 0.5, s: sc, gw: S.w - 30 - 92 * sc - 16 });
        return out; }
      const cols = Math.min(4, n), rows = Math.ceil(n / cols), rh = S.h / rows;
      for (let i = 0; i < n; i++) { const r = Math.floor(i / cols), c = i % cols, inRow = Math.min(cols, n - r * cols), gw = S.w / inRow, sc = Math.min(1.7, gw / 150, (rh - 62) / 52);
        out.push({ cx: gw * (c + 0.5), by: rh * r + rh * 0.08 + 50 * sc, s: sc, gw }); }
      return out; },
    tap(x, y, S) { const X = S.data; if (!X) return; const P = COMMISSIONS.layout(S, X.L.length); let best = 0, bd = 1e9; P.forEach((p, i) => { const d = Math.hypot(p.cx - x, p.by - 30 - y); if (d < bd) { bd = d; best = i; } }); if (window.FORGE && FORGE.openAI) FORGE.openAI(X.L[best].ai); },
    draw(g, S, I) {
      const X = S.data, w = S.w, h = S.h, L = X.L, P = COMMISSIONS.layout(S, L.length);
      const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "rgba(10,8,12,0.0)"); bg.addColorStop(0.55, "rgba(40,16,8,0.35)"); bg.addColorStop(1, "rgba(90,30,10,0.55)"); g.fillStyle = bg; g.fillRect(0, 0, w, h);
      I.halo(g, w * 0.5, h * 1.05, Math.max(w, h) * 0.75, "#ff5a1f", 0.28);   /* the hearth below, out of frame */
      const R = I.rand(7); for (let k = 0; k < 40; k++) { const r = R(), r2 = R(), life = S.still ? r2 : ((S.t * (0.05 + r * 0.08) + r2) % 1), x = r * w + Math.sin(S.t * 0.7 + k) * 8, y = h - life * h * 1.1; I.dot(g, x, y, 0.6 + r * 1.2, "#ffb067", (1 - life) * 0.6); }
      L.forEach((p, i) => { const { cx, by, s } = P[i], col = HEAT[p.st], grow = S.still ? 1 : I.ease(Math.min(1, S.t / 1.4 - i * 0.07)), pulse = p.st === "review" && !S.still ? 0.75 + 0.25 * Math.sin(S.t * 3 + i) : 1;
        I.halo(g, cx, by - 44 * s, 70 * s * grow, col, 0.32 * pulse);
        anvil(g, cx, by, s, col);
        /* the piece on the face: an ingot for work in the fire, a finished bar for review, a bright blade when accepted */
        const iw = (p.st === "done" ? 46 : p.st === "review" ? 40 : 30) * s, ih = 7 * s, iy = by - 40 * s - ih;
        I.glow(g, col, 18 * pulse); g.fillStyle = I.rgba(col, 0.95 * grow); g.beginPath(); g.moveTo(cx - iw / 2 + 3 * s, iy); g.lineTo(cx + iw / 2, iy); g.lineTo(cx + iw / 2 - 3 * s, iy + ih); g.lineTo(cx - iw / 2, iy + ih); g.closePath(); g.fill(); I.noGlow(g);
        I.line(g, cx - iw / 2 + 4 * s, iy + 1.5 * s, cx + iw / 2 - 2 * s, iy + 1.5 * s, "#ffffff", 1, 0.55 * grow);
        if (p.st === "fire" || p.st === "late" || p.st === "owner") for (let k = 0; k < 7; k++) { const r = I.rand(i * 31 + k)(), life = S.still ? r : ((S.t * (0.6 + r * 0.5) + r) % 1), a = -Math.PI / 2 + (r - 0.5) * 1.6, d = life * 46 * s; I.dot(g, cx + Math.cos(a) * d, iy + Math.sin(a) * d, 1.3 * s, "#fff1c9", (1 - life) * 0.9); }
        if (P[i].list) { const tx = cx + 46 * s + 14, tw = P[i].gw, ty = P[i].ty;
          I.text(g, I.fit(g, p.name, tw, 14, 600), tx, ty - 8, { size: 14, weight: 600 });
          const meta = p.ai + " · " + p.flag + " · "; I.text(g, I.fit(g, meta, tw, 11.5), tx, ty + 10, { size: 11.5, color: "#cfd8ea", alpha: 0.85 });
          g.font = "500 11.5px Outfit, system-ui, sans-serif"; const mw = Math.min(tw, g.measureText(meta).width);
          I.text(g, I.fit(g, p.note, Math.max(20, tw - mw), 11.5, 600), tx + mw, ty + 10, { size: 11.5, weight: 600, color: col, alpha: 0.95 });
          if (i < L.length - 1) { const ly = (S.h / L.length) * (i + 1); I.line(g, tx, ly, w - 14, ly, "#ffffff", 1, 0.07); }
          return; }
        const tw = P[i].gw - 16, ty = by + 18, big = Math.min(15, 11 + s * 2.2);
        I.text(g, I.fit(g, p.name, tw, big, 600), cx, ty, { size: big, weight: 600, align: "center" });
        I.text(g, I.fit(g, p.ai + " · " + p.flag, tw, 11.5), cx, ty + 18, { size: 11.5, align: "center", color: "#cfd8ea", alpha: 0.85 });
        I.text(g, I.fit(g, p.note, tw, 11.5, 600), cx, ty + 33, { size: 11.5, weight: 600, align: "center", color: col, alpha: 0.95 }); });
    },
  };
  const CRUCIBLES = {
    label: "Each AI as a crucible filled to its open homework, with its floor marked. Tap one for that AI.",
    /* tap a crucible: that AI's card (what it has, what it did this week, its scores over time, what is next) */
    tap(x, y, S) { const L = S.data && S.data.show; if (!L || !L.length) return; const i = Math.max(0, Math.min(L.length - 1, Math.floor(x / (S.w / L.length)))); if (window.FORGE && FORGE.openAI) FORGE.openAI(L[i].ai); },
    data() { const D = window.FORGE ? FORGE.data() : null; if (!D) return null; const show = D.per.filter((p) => p.n || p.open.length || p.mine.length); return { D, show, open: D.tasks.filter((t) => t.status === "todo").length + D.assignments.filter((a) => a.state !== "reviewed").length }; },
    readouts(X) { const all = [...X.D.scores, ...X.D.hubScores.filter((x) => x.score != null)], avg = all.length ? all.reduce((s, x) => s + x.score, 0) / all.length : null, best = X.show.filter((p) => p.recent != null).sort((a, b) => b.recent - a.recent)[0];
      return [{ v: X.open, k: "To do now" }, { v: all.length ? all.length : "—", k: all.length ? "Submissions scored" : "Scores loading" }, { v: best ? best.ai : "—", k: best ? `Best, last 10 · ${best.recent.toFixed(1)}` : "Best recent" }]; },
    draw(g, S, I) {
      const X = S.data, list = X.show.length ? X.show : ["Grok", "Gemini", "Muse", "ChatGPT"].map((ai) => ({ ai, avg: null, recent: null, open: [], mine: [], n: 0 })), n = list.length, w = S.w, h = S.h, gap = w / n, top = h * 0.26, bot = h - 60, A = S.accent;
      const max = Math.max(1, ...list.map((p) => Math.max(p.open.length, p.floor || 0))) * 1.08; /* one scale for every crucible */
      const floor = g.createLinearGradient(0, bot - 20, 0, h); floor.addColorStop(0, "rgba(0,0,0,0)"); floor.addColorStop(1, I.rgba(A, 0.25)); g.fillStyle = floor; g.fillRect(0, bot - 20, w, h);
      list.forEach((p, i) => { const cx = gap * (i + 0.5), cw = Math.min(64, gap * 0.62), lvl = p.open.length / max, grow = S.still ? 1 : I.ease(Math.min(1, S.t / 1.8 - i * 0.08)), fillTop = bot - (bot - top) * lvl * grow;
        const heat = I.mix("#ff3d1f", "#ffe9a8", lvl), body = () => { g.beginPath(); g.moveTo(cx - cw / 2, top); g.lineTo(cx - cw * 0.38, bot); g.quadraticCurveTo(cx, bot + 14, cx + cw * 0.38, bot); g.lineTo(cx + cw / 2, top); };
        if (p.open.length) { g.save(); body(); g.clip(); const m = g.createLinearGradient(0, fillTop, 0, bot + 14); m.addColorStop(0, I.rgba(heat, 1)); m.addColorStop(1, I.rgba("#ff3d1f", 0.9)); g.fillStyle = m; g.fillRect(cx - cw, fillTop, cw * 2, bot - fillTop + 20);
        if (!S.still) for (let k = 0; k < 3; k++) { const yy = fillTop + 3 + Math.sin(S.t * 2 + k + i) * 2; I.line(g, cx - cw / 2, yy + k * 4, cx + cw / 2, yy + k * 4 + Math.sin(S.t + k) * 2, "#ffffff", 1, 0.18); } g.restore(); } /* nothing to do: an empty crucible */
        if (lvl) I.halo(g, cx, fillTop, cw * 1.4, heat, 0.55);
        I.glow(g, p.probation ? "#ff7a8c" : A, 12); body(); g.strokeStyle = I.rgba(p.probation ? "#ff7a8c" : "#ffd36b", 0.9); g.lineWidth = 2; g.stroke(); I.noGlow(g);
        if (p.probation) { I.line(g, cx + cw * 0.3, top, cx + cw * 0.18, top + 10, "#ff7a8c", 1.5, 0.9); I.line(g, cx + cw * 0.18, top + 10, cx + cw * 0.26, top + 18, "#ff7a8c", 1.5, 0.9); }
        if (p.floor) { const ry = bot - (bot - top) * (p.floor / max); I.line(g, cx - cw / 2 - 6, ry, cx + cw / 2 + 6, ry, "#ffffff", 1.5, 0.85); }
        const embers = p.open.length; for (let k = 0; k < Math.min(14, embers * 2); k++) { const r = I.rand(i * 99 + k)(), life = S.still ? r : ((S.t * (0.25 + r * 0.3) + r) % 1), ex = cx + (r - 0.5) * cw * 0.8 + Math.sin(S.t * 2 + k) * 4, ey = top - life * (top - 8);
          I.halo(g, ex, ey, 6, "#ffb347", (1 - life) * 0.9); I.dot(g, ex, ey, 1.4, "#fff4d6", 1 - life); }
        const fit = (t, big) => Math.min(big, (gap - 6) / (t.length * 0.56)); /* long names shrink to their column instead of running into the next */
        I.text(g, p.ai, cx, bot + 22, { size: fit(p.ai, 11.5), weight: 600, align: "center" });
        const todo = p.open.length + " to do"; I.text(g, todo, cx, bot + 37, { size: fit(todo, 10.5), weight: 600, align: "center", color: lvl ? heat : "#cfd8ea", alpha: 0.95 });
        if (p.floor) { const fl = "floor " + p.floor; I.text(g, fl, cx, bot + 50, { size: fit(fl, 9.5), align: "center", color: p.open.length < p.floor ? "#ff9aa8" : "#cfd8ea", alpha: 0.85 }); } });
    },
  };
  (window.FORGE_STAGE_MOUNT || PK.stage)(LAB ? COMMISSIONS : CRUCIBLES);
})();
