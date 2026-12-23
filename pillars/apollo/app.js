/* Apollo Temple v3: 1-tap quick-fill presets, 7-axis Biometric Radar canvas, Weekly Clinical Review + Health Connect JSON import, USDA foods & 40 biomarkers.  (APO-GEM-04)  (APO-GEM-05) */
(function () {
  "use strict";
  const { $, h, num, day, toast, store, download, pickFile, tabs, spark, field, G } = PK;
  const S = store("apollo");
  const app = $("#app");
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  field({ count: 950, at: [0.76, 0.3], scale: 0.25, glyph: (n) => Array.from({ length: 7 }, (_, i) => G.ring(Math.round(n / 7), 0.16 + i * 0.11)).flat() });

  const FIELDS = [
    ["weight", "Weight", "lb", "0.1"],
    ["sleep", "Sleep", "h", "0.1"],
    ["steps", "Steps", "", "1"],
    ["train", "Training", "min", "1"],
    ["calories", "Calories", "kcal", "1"],
    ["protein", "Protein", "g", "1"],
    ["water", "Water", "cups", "1"],
    ["mood", "Mood", "1-5", "1"]
  ];
  /* Targets are yours or nothing (22 Dec 2026, second room): the page used to write 7.5 h, 8,000 steps, 30 min, 2,200 kcal, 150 g,
     8 cups and mood 4 into your targets the first time it opened, and the arches, rings and radar measured you against them. Now an
     empty target stays empty. A stored set that is exactly that old starting set is put aside under "goals_seeded" (kept, exported,
     one tap brings it back from Your targets); anything you changed yourself stays as it is. */
  const GOALS = { weight: null, sleep: null, steps: null, train: null, calories: null, protein: null, water: null, mood: null };
  const SEEDED = { weight: null, sleep: 7.5, steps: 8000, train: 30, calories: 2200, protein: 150, water: 8, mood: 4 };
  (function putAsideSeed() {
    const g = S.get("goals"); if (!g || typeof g !== "object") return;
    const keys = Object.keys(SEEDED); if (Object.keys(g).length !== keys.length || !keys.every((k) => (g[k] ?? null) === SEEDED[k])) return;
    if (S.get("goals_seeded") == null) S.set("goals_seeded", g);
    try { localStorage.removeItem("prometheus.apollo.goals"); } catch (_) { /* stays as it was */ }
  })();

  app.innerHTML = `
    <div class="tabs" role="tablist">
      <button class="tab" role="tab" id="t-today" aria-controls="p-today">Today</button>
      <button class="tab" role="tab" id="t-trend" aria-controls="p-trend">Trends</button>
      <button class="tab" role="tab" id="t-data" aria-controls="p-data">Foods and labs</button>
      <button class="tab" role="tab" id="t-hist" aria-controls="p-hist">History</button>
    </div>

    <section id="p-today" role="tabpanel" class="grid">
      <div class="glass lit span-4"><div class="stat-k">Days in a row</div><div class="stat-v big" id="a-streak">0</div><div class="stat-s" id="a-streak-s">days logged in a row</div></div>
      <div class="glass span-4"><h2>Your week against your targets</h2><div id="a-goalbars"></div></div>
      <details class="glass span-4 a-fold"><summary>Your week as one shape</summary><canvas id="a-radar" style="width:100%;height:220px;display:block"></canvas></details>

      <details class="glass span-12 a-fold a-every">
        <summary>Every field, any day</summary>
        <div class="row-actions" style="flex-wrap:wrap;gap:8px;margin:8px 0 12px">
          <button class="btn quiet small" id="aq-copy" type="button">Same as yesterday</button>
          <button class="btn quiet small" id="aq-water" type="button">+2 cups water</button>
          <button class="btn quiet small" id="aq-steps" type="button">+2,000 steps</button>
        </div>
        <form class="form" id="a-form">
          <label class="f">Day<input name="date" type="date" required></label>
          ${FIELDS.map(([k, l, u, st]) => `<label class="f">${l}${u ? " (" + u + ")" : ""}<input name="${k}" type="number" step="${st}" min="0" ${k === "mood" ? 'max="5"' : ""}></label>`).join("")}
          <label class="f wide">What you did or ate<input name="what" maxlength="120"></label>
          <div class="wide row-actions"><button class="btn" type="submit">Save day</button></div>
        </form>
      </details>
    </section>

    <section id="p-trend" role="tabpanel" class="grid">
      <div class="glass lit span-6"><h2>This week against the last thirty days</h2><div id="a-review"></div></div>
      <details class="glass span-6 a-fold"><summary>Bring in days from your phone</summary>
        <p class="sub">Paste what your phone's health app exported, or pick the file: one entry per day with its date and any of steps, sleep, weight, calories and protein. It adds to the days you have here and keeps what it doesn't mention.</p>
        <form class="form" id="a-hc-form">
          <label class="f wide"><textarea id="a-hc-json" rows="4" aria-label="What your phone exported"></textarea></label>
          <div class="wide row-actions"><button class="btn small" type="submit">Add these days</button><button class="btn quiet small" id="a-hc-file" type="button">Pick the file</button></div>
        </form>
      </details>
      ${["weight", "sleep", "steps", "train", "protein", "calories"].map((k) => `<div class="glass span-4"><div class="stat-k">${FIELDS.find((f) => f[0] === k)[1]}</div><div class="stat-v" id="at-${k}-v">—</div><div class="stat-s" id="at-${k}-s"></div><canvas class="spark" id="at-${k}" style="width:100%;height:70px;display:block"></canvas></div>`).join("")}
    </section>

    <section id="p-data" role="tabpanel" class="grid">
      <div id="apollo-data" class="span-12"></div>
      <details class="glass span-12 a-fold"><summary>Lab markers and their ranges</summary><div id="apollo-biomarkers"></div></details>
    </section>

    <section id="p-hist" role="tabpanel" class="grid">
      <div class="glass span-8 scroll-x"><h2>Every day you logged</h2>
        <table class="t"><thead><tr><th>Day</th>${FIELDS.map((f) => `<th>${f[1]}</th>`).join("")}<th></th></tr></thead><tbody id="a-rows"></tbody></table>
      </div>
      <div class="glass span-4" id="a-targets"><h2>Your targets</h2>
        <p class="stat-s" id="a-goals-note">Set the ones you want; the arches fill toward them. Leave one empty and nothing is assumed.</p>
        <form class="form" id="a-goals">${Object.keys(GOALS).map((k) => `<label class="f">${FIELDS.find((f) => f[0] === k)?.[1] || k}<input name="${k}" type="number" step="0.1" min="0"></label>`).join("")}
          <div class="wide row-actions"><button class="btn" type="submit">Save targets</button></div>
        </form>
      </div>
    </section>`;

  const REVIEW_KEYS = ["weight", "sleep", "steps", "train", "protein", "calories"];
  const days = () => S.get("days", {});
  const notify = () => window.dispatchEvent(new CustomEvent("pk:store", { detail: { pillar: "apollo", k: "days" } }));
  const backDateFrom = (anchor, n) => { const d = new Date(anchor + "T12:00:00"); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
  const backDate = (n) => backDateFrom(day(), n);

  function lastN(d, k, n, anchor = day()) {
    const out = [];
    for (let i = n - 1; i >= 0; i--) {
      const dt = backDateFrom(anchor, i), r = d && d[dt];
      if (r && r[k] != null && r[k] !== "" && !Number.isNaN(+r[k])) out.push({ d: dt, y: +r[k] });
    }
    return out;
  }
  const avg = (arr) => (arr.length ? arr.reduce((s, x) => s + x.y, 0) / arr.length : null);
  function streak(d) {
    let n = 0;
    for (let i = 0; i < 365; i++) { const dt = backDate(i); if (d[dt]) n++; else if (i > 0) break; }
    return n;
  }

  function resolveAnchor(d, asOfOpt) {
    if (typeof asOfOpt === "string" && /^\d{4}-\d{2}-\d{2}$/.test(asOfOpt)) return asOfOpt;
    if (asOfOpt && typeof asOfOpt === "object" && /^\d{4}-\d{2}-\d{2}$/.test(asOfOpt.today || "")) return asOfOpt.today;
    const todayStr = day();
    const keys = Object.keys(d || {}).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort();
    if (!keys.length) return todayStr;
    const winStart = backDateFrom(todayStr, 29);
    if (keys.some((k) => k >= winStart && k <= todayStr)) return todayStr;
    return keys[keys.length - 1];
  }

  function computeReview(daysMap, asOfOpt) {
    const d = daysMap && typeof daysMap === "object" ? daysMap : days();
    const anchor = resolveAnchor(d, asOfOpt);
    const metrics = {};
    for (const k of REVIEW_KEYS) {
      const f = FIELDS.find((x) => x[0] === k) || [k, k, ""];
      const w7 = lastN(d, k, 7, anchor);
      const w30 = lastN(d, k, 30, anchor);
      const avg7 = avg(w7);
      const avg30 = avg(w30);
      const delta = avg7 != null && avg30 != null ? avg7 - avg30 : null;
      metrics[k] = { key: k, label: f[1], unit: f[2], avg7, avg30, delta, count7: w7.length, count30: w30.length };
    }
    const latestWeight = lastN(d, "weight", 30, anchor).slice(-1)[0]?.y ?? null;
    const proteinAnchor = latestWeight ? Math.round(latestWeight * 0.8) : null;
    return { asOf: anchor, metrics, ...metrics, latestWeight, proteinAnchor, daysCount: Object.keys(d).length };
  }

  const APOLLO_API = {
    data: () => {
      const d = days();
      return { days: d, goals: { ...GOALS, ...S.get("goals", GOALS) }, streak: streak(d), review: computeReview(d, day()), labs: S.get("labs", {}), meals: S.list("meals") };
    },
    computeReview,
    fields: FIELDS,
    /* the room's own log (room.js): put one day, give back exactly what was there before so Undo can restore it */
    put(date, rec) {
      const x = days(), was = x[date] ? { ...x[date] } : null;
      if (rec && Object.keys(rec).length) x[date] = rec; else delete x[date];
      S.set("days", x);
      if (rec && Object.keys(rec).length && window.PB && PB.events) PB.events.publish({ type: "apollo.day.logged", pillar: "apollo", title: `${date}${rec.what ? " · " + rec.what : ""}` });
      if (F.date.value === date) fill(); paint(); notify(); return was;
    },
  };
  if (typeof window !== "undefined") window.APOLLO = APOLLO_API;
  if (typeof globalThis !== "undefined") globalThis.APOLLO = APOLLO_API;

  function drawRadar(d, g) {
    const cv = document.getElementById("a-radar"); if (!cv) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(220, cv.clientWidth || 260), H = cv.clientHeight || 220;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const c = cv.getContext ? cv.getContext("2d") : null; if (!c) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    /* only the measures you set a target for: a shape against made-up targets said nothing about you (22 Dec 2026) */
    const axes = [["Sleep", "sleep"], ["Steps", "steps"], ["Training", "train"], ["Protein", "protein"], ["Water", "water"], ["Calories", "calories"], ["Mood", "mood"]]
      .filter(([, k]) => g[k] > 0).map(([n, k]) => [n, avg(lastN(d, k, 7)), g[k]]);
    if (axes.length < 3) { c.font = "14px system-ui, sans-serif"; c.fillStyle = "#cfc6b4"; c.textAlign = "center"; c.fillText("Set three targets or more", W / 2, H / 2 - 8); c.fillText("and your week takes a shape here.", W / 2, H / 2 + 14); return; }
    const cx = W / 2, cy = H / 2 + 4, R = Math.min(W, H) * 0.34;
    const cs = typeof getComputedStyle === "function" ? getComputedStyle(document.body) : { getPropertyValue: () => "" };
    const ac = cs.getPropertyValue("--accent").trim() || "#ff9d5c", ac2 = cs.getPropertyValue("--accent-2").trim() || "#4de8ff";
    c.strokeStyle = "rgba(255,255,255,0.1)"; c.lineWidth = 1;
    [0.33, 0.66, 1].forEach((f) => {
      c.beginPath();
      axes.forEach((_, i) => {
        const a = -Math.PI / 2 + (i / axes.length) * Math.PI * 2;
        const x = cx + Math.cos(a) * R * f, y = cy + Math.sin(a) * R * f;
        i === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
      });
      c.closePath(); c.stroke();
    });
    c.font = "13px system-ui, sans-serif"; c.fillStyle = "#cfc6b4"; c.textAlign = "center";
    axes.forEach(([label], i) => {
      const a = -Math.PI / 2 + (i / axes.length) * Math.PI * 2;
      c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.stroke();
      c.fillText(label, cx + Math.cos(a) * (R + 18), cy + Math.sin(a) * (R + 14) + 3);
    });
    c.beginPath();
    axes.forEach(([, v, tgt], i) => {
      const ratio = v == null ? 0.1 : Math.max(0.1, Math.min(1.1, v / Math.max(1, tgt)));
      const a = -Math.PI / 2 + (i / axes.length) * Math.PI * 2;
      const x = cx + Math.cos(a) * R * ratio, y = cy + Math.sin(a) * R * ratio;
      i === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
    });
    c.closePath(); c.fillStyle = ac2 + "33"; c.fill(); c.strokeStyle = ac; c.lineWidth = 2; c.stroke();
  }

  function paint() {
    const d = days(), g = { ...GOALS, ...S.get("goals", GOALS) };
    const st = streak(d);
    const nAll = Object.keys(d).length, sc = $("#a-streak").closest(".glass");
    if (sc && sc.hidden !== !nAll) sc.hidden = !nAll;   // nothing logged yet: no "0 days in a row" card (round 2)
    if (sc) sc.querySelector(".stat-k").textContent = st ? "Days in a row" : "Days logged";
    $("#a-streak").textContent = st || nAll;
    $("#a-streak-s").textContent = st ? nAll + (nAll === 1 ? " day" : " days") + " logged in all" : "Log today to start a run of days";
    $("#a-goalbars").innerHTML = ["sleep", "steps", "train", "protein", "water"].map((k) => {
      const a = avg(lastN(d, k, 7)), goal = g[k], f = FIELDS.find((x) => x[0] === k);
      if (!goal || !f) return "";
      const pct = a == null ? 0 : Math.min(100, (a / goal) * 100);
      return `<div class="gb"><div class="gb-h"><span>${f[1]}</span><span class="meta">${a == null ? "—" : num(a, k === "sleep" ? 1 : 0)} / ${goal} ${f[2]}</span></div><div class="gb-t"><div class="gb-f" style="width:${pct}%"></div></div></div>`;
    }).join("") || `<p class="stat-s">No targets yet. Set them under History, and this shows your week against them.</p>`;
    drawRadar(d, g);
    const seed = S.get("goals_seeded"), note = $("#a-goals-note");
    if (note) { note.replaceChildren(document.createTextNode("Set the ones you want; the arches fill toward them. Leave one empty and nothing is assumed."));
      if (seed && !S.get("goals")) { const b = h("button.btn.quiet.small", { type: "button" }, "Use the starting targets"); b.onclick = () => { S.set("goals", seed); toast("Starting targets in use", 8000, () => { try { localStorage.removeItem("prometheus.apollo.goals"); } catch (_) {} paint(); notify(); }); paint(); notify(); };
        note.append(document.createElement("br"), document.createTextNode("The page once filled in starting targets for you (7.5 h sleep, 8,000 steps, 30 min training, 8 cups water and more). They are put aside, not lost. "), b); } }

    const rev = computeReview(d, day());
    const revRows = REVIEW_KEYS.map((k) => {
      const m = rev.metrics[k];
      const dec = k === "weight" || k === "sleep" ? 1 : 0;
      const tgt = g[k] ? ` (target ${g[k]})` : "";
      return `<div class="kv"><span>${m.label}${tgt}</span><b>7d: ${m.avg7 == null ? "—" : num(m.avg7, dec)} · 30d: ${m.avg30 == null ? "—" : num(m.avg30, dec)}${m.delta != null ? ` (${m.delta >= 0 ? "+" : ""}${num(m.delta, dec)})` : ""}</b></div>`;
    });
    if (rev.proteinAnchor) revRows.push(`<div class="kv"><span>Recommended protein anchor (~0.8g/lb)</span><b>${rev.proteinAnchor} g/day</b></div>`);
    $("#a-review").innerHTML = revRows.join("");

    for (const k of REVIEW_KEYS) {
      const l = lastN(d, k, 30), a = avg(l), f = FIELDS.find((x) => x[0] === k);
      const dec = k === "weight" || k === "sleep" ? 1 : 0;
      $("#at-" + k + "-v").textContent = a == null ? "—" : num(a, dec) + (f[2] ? " " + f[2] : "");
      $("#at-" + k + "-s").textContent = l.length ? `${l.length}d · range ${num(Math.min(...l.map((x) => x.y)), dec)}–${num(Math.max(...l.map((x) => x.y)), dec)}` : "no entries yet";
      spark($("#at-" + k), l.map((x, i) => ({ x: i, y: x.y })));
    }

    const keys = Object.keys(d).sort().reverse().slice(0, 45);
    $("#a-rows").innerHTML = keys.map((k) => `<tr><td>${k}${d[k].what ? `<div class="meta">${esc(d[k].what)}</div>` : ""}</td>${FIELDS.map((f) => `<td>${d[k][f[0]] ?? "—"}</td>`).join("")}<td><button class="btn quiet small" data-del="${k}" type="button">×</button></td></tr>`).join("")
      || `<tr><td colspan="${FIELDS.length + 2}" class="empty">No days logged yet.</td></tr>`;
    $("#a-rows").querySelectorAll("[data-del]").forEach((b) => (b.onclick = () => {
      if (confirm("Delete " + b.dataset.del + "?")) { const x = days(); delete x[b.dataset.del]; S.set("days", x); toast("Deleted"); paint(); notify(); }
    }));

    const G2 = $("#a-goals"); for (const k of Object.keys(GOALS)) if (G2[k]) G2[k].value = g[k] ?? "";
  }

  const F = $("#a-form"); F.date.value = day();
  function fill() { const r = days()[F.date.value] || {}; for (const [k] of FIELDS) F[k].value = r[k] ?? ""; F.what.value = r.what || ""; }
  /* The form's day follows the calendar until you pick another one (22 Dec 2026): left open overnight, the page kept yesterday's date,
     and "+2 cups water" the next morning went into yesterday. A day you pick yourself stays picked. */
  let pickedDay = false;
  F.date.addEventListener("change", () => { pickedDay = F.date.value !== day(); fill(); }); fill();
  const keepToday = () => { if (!pickedDay && F.date.value !== day()) { F.date.value = day(); fill(); } };
  document.addEventListener("visibilitychange", () => { if (!document.hidden) keepToday(); });

  function saveForm(msg) {
    const x = days(), r = {};
    for (const [k] of FIELDS) if (F[k].value !== "") r[k] = +F[k].value;
    if (F.what.value.trim()) r.what = F.what.value.trim();
    if (!Object.keys(r).length) { toast("Nothing to save"); return; }
    x[F.date.value] = r; S.set("days", x);
    if (window.PB && PB.events) PB.events.publish({ type: "apollo.day.logged", pillar: "apollo", title: `${F.date.value}${r.what ? " · " + r.what : ""}` });
    toast(msg || "Saved " + F.date.value); paint(); notify();
  }
  F.addEventListener("submit", (e) => { e.preventDefault(); saveForm(); });

  $("#aq-copy").onclick = () => {
    keepToday(); const d = days(), prev = Object.keys(d).filter((k) => k < F.date.value).sort().reverse()[0];
    if (!prev) { toast("No earlier day to copy"); return; }
    const r = d[prev]; for (const [k] of FIELDS) if (r[k] != null) F[k].value = r[k];
    saveForm("Carried forward from " + prev);
  };
  $("#aq-water").onclick = () => { keepToday(); F.water.value = (+F.water.value || 0) + 2; saveForm("+2 cups water"); };
  $("#aq-steps").onclick = () => { keepToday(); F.steps.value = (+F.steps.value || 0) + 2000; saveForm("+2,000 steps"); };

  function mergeHealthJson(rawText) {
    const parsed = JSON.parse(rawText);
    const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.days) ? parsed.days : Object.entries(parsed).map(([date, obj]) => ({ date, ...(obj || {}) })));
    const cur = days(), before = JSON.stringify(cur); let count = 0;
    for (const row of list) {
      const dt = String(row.date || row.day || "").slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) continue;
      const next = { ...(cur[dt] || {}) };
      for (const [k] of FIELDS) if (row[k] != null && !Number.isNaN(+row[k])) next[k] = +row[k];
      if (row.sleepHours != null) next.sleep = +row.sleepHours;
      if (row.stepCount != null) next.steps = +row.stepCount;
      cur[dt] = next; count++;
    }
    S.set("days", cur); toast(`Added ${count} days from your phone`, 10000, () => { S.set("days", JSON.parse(before)); fill(); paint(); notify(); toast("Put back as it was"); }); fill(); paint(); notify();
  }
  $("#a-hc-form").addEventListener("submit", (e) => {
    e.preventDefault();
    try { mergeHealthJson($("#a-hc-json").value); $("#a-hc-json").value = ""; }
    catch (err) { toast("That text could not be read as days: " + err.message); }
  });
  $("#a-hc-file").onclick = async () => {
    const f = await pickFile(); if (!f) return;
    try { mergeHealthJson(await f.text()); } catch (err) { toast("That file could not be read: " + err.message); }
  };

  $("#a-goals").addEventListener("submit", (e) => {
    e.preventDefault(); const g = {};
    for (const k of Object.keys(GOALS)) g[k] = e.target[k].value === "" ? null : +e.target[k].value;
    S.set("goals", g); toast("Targets saved"); paint(); notify();
  });

  $("#export").onclick = () => download(`apollo_${day()}.json`, S.dump());
  $("#import").onclick = async () => { const f = await pickFile(); if (!f) return; try { S.load(JSON.parse(await f.text())); toast("Imported"); fill(); paint(); notify(); } catch (e) { toast(e.message); } };

  tabs(app, (id) => { if (id === "p-today" || id === "p-trend") { fill(); paint(); } });
  paint();

  /* Foods and labs load when you open them (round 2: the 900 foods and 450 activities were read and drawn on every visit, about 170 KB
     and most of the second the page froze as it opened). The same four scripts, in the same order, the first time the section shows. */
  (function lazyLookup() {
    const box = document.getElementById("apollo-data"); if (!box) return;
    const SRC = ["foods.js", "exercises.js", "meal-journal.js", "lookup.js"]; let went = false;
    const go = () => { if (went) return; went = true; if (io) io.disconnect();
      box.replaceChildren(h("p.stat-s", null, "Opening foods and labs…"));
      const next = (i) => { if (i >= SRC.length) return; const sc = document.createElement("script"); sc.src = SRC[i]; sc.async = false;
        sc.onload = () => { if (i === SRC.length - 2) box.replaceChildren(); next(i + 1); }; sc.onerror = () => box.replaceChildren(h("p.stat-s", null, "Foods and labs could not open. Reload to try again.")); document.body.appendChild(sc); };
      next(0); };
    const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) go(); }) : null;
    if (io) io.observe(box); else go();
    window.APOLLO_LOOKUP = go;
  })();

  /* Water and easy-pace heart rate: two rules of thumb */
  (function mountApolloAltitude() {
    const host = $("#app");
    if (!host || typeof host.appendChild !== "function" || $("#ap-alt-v2")) return;
    /* folded (22 Dec 2026): two rules of thumb, said as rules of thumb, closed until you want them */
    const sec = h("details.glass.a-fold", { id: "ap-alt-v2", style: "margin-top:14px" });
    sec.innerHTML = `<summary>Water and easy-pace heart rate</summary>
      <p class="stat-s">Rules of thumb, not measurements: half your weight in ounces of water a day, 12 oz more for each half hour of training and 16 oz more for dry mountain air; for an easy aerobic pace, 180 minus your age, and up to ten beats under it.</p>
      <div class="form" style="margin-top:8px">
        <label class="f">Weight (lb)<input id="apa-wt" type="number" min="80" max="400" placeholder="lb"></label>
        <label class="f">Training (min)<input id="apa-min" type="number" min="0" max="300" placeholder="min"></label>
        <label class="f">Age (years)<input id="apa-age" type="number" min="15" max="95" placeholder="yrs"></label>
      </div>
      <div id="apa-out" class="stat-s" style="margin-top:8px"></div>`;
    host.appendChild(sec);
    const d0 = days();
    const dates = Object.keys(d0).sort().reverse();
    const lastWt = dates.map((k) => d0[k]?.weight).find((v) => v != null && Number.isFinite(+v));
    const lastTrain = dates.map((k) => d0[k]?.train).find((v) => v != null && Number.isFinite(+v));
    if (lastWt != null) $("#apa-wt").value = lastWt;
    if (lastTrain != null) $("#apa-min").value = lastTrain;
    function upd() {
      const wtRaw = $("#apa-wt").value.trim(), minRaw = $("#apa-min").value.trim(), ageRaw = $("#apa-age").value.trim();
      const wt = wtRaw !== "" && Number.isFinite(+wtRaw) && +wtRaw >= 80 ? +wtRaw : null;
      const mins = minRaw !== "" && Number.isFinite(+minRaw) && +minRaw >= 0 ? +minRaw : 0;
      const age = ageRaw !== "" && Number.isFinite(+ageRaw) && +ageRaw >= 15 && +ageRaw <= 95 ? +ageRaw : null;
      const parts = [];
      if (wt != null) {
        const oz = Math.round(wt * 0.5) + Math.round((mins / 30) * 12) + 16;
        parts.push(`<span class="pill">Water: ${oz} oz a day (${(oz * 0.0296).toFixed(1)} L)</span> with the 16 oz for mountain air`);
      }
      if (age != null) {
        const z2Hi = 180 - age, z2Lo = z2Hi - 10;
        parts.push(`<span class="pill">Easy pace: ${z2Lo}–${z2Hi} beats a minute</span>`);
      }
      if (!parts.length) {
        $("#apa-out").textContent = "Type your weight and age (or log your weight today) to see both.";
        return;
      }
      $("#apa-out").innerHTML = parts.join(" · ");
    }
    ["apa-wt", "apa-min", "apa-age"].forEach((id) => $("#" + id).addEventListener("input", upd));
    upd();
  })();
})();
