/* Bastion v2: the mountain community readiness (4,632 ft · CAZ336 · CAZ597 · San Andreas · PG&E PSPS), inventory weights with 25 lb / 30 lb go-bag cap,
   scenario auto-matching against packed items, seasonal mode toggle (Winter Chains/Freeze vs Summer Wildfire/PSPS), and live NWS watch. */
(function () {
  "use strict";
  const { $, h, day, toast, store, download, pickFile, field, G } = PK;
  const S = store("bastion");
  const app = $("#app");
  field({ count: 800, at: [0.74, 0.34], scale: 0.22, glyph: (n) => [...G.poly(Math.round(n * 0.7), [[-0.8, 0.6], [0, -0.8], [0.8, 0.6], [-0.8, 0.6]]), ...G.ring(Math.round(n * 0.3), 0.18)] });
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const CATS = ["water", "food", "shelter", "warmth", "power", "light", "medical", "tools", "comms", "documents", "other"];
  const LOCS = ["bag", "house", "car"];
  const SCENARIOS = {
    "72-hour bag": ["Water (3L+)", "Filtration or purification", "Food for 3 days", "Shelter / tarp", "Warm layer + rain shell", "Headlamp + batteries", "First aid kit", "Fire kit", "Knife / multitool", "Cash + documents copies", "Phone battery bank", "Meds (7-day buffer)"],
    "Car kit": ["Water (1 gal)", "Blanket", "Jumper pack", "Tire repair + inflator", "Flashlight", "Snacks", "Ice scraper / chains as season needs", "Paper map of the mountain exits"],
    "House shelter-in": ["Water storage filled", "Pantry buffer (2 weeks)", "Propane / heat backup checked", "Flashlights + lantern batteries", "Generator or power station charged", "Pipes / freeze prep done", "Car fueled above half", "Medications buffer"],
    "Red Cross 72-hour baseline": ["Water 1 gal/person/day (3-day evac)", "Food 3-day non-perishable", "Flashlight", "Battery/hand-crank radio (NOAA Weather Radio if possible)", "Extra batteries", "First aid kit", "Medications 7-day + medical items", "Multi-purpose tool", "Sanitation & hygiene", "Copies of personal documents", "Cell phone with chargers", "Family & emergency contact info", "Extra cash", "Emergency blanket", "Map(s) of the area"],
    /* BAS-GEM-04 (2026-11-17): pet evacuation, from Gemini's Kern alerts guide. */
    "Pet evacuation": ["Wolfgang: harness, leash, 3-day food, water bowl", "Cat carriers ×4, labeled", "Petlibro feeders: fresh D-cell backup batteries", "Litter + waste bags (3 days)", "Pet meds + vet record copies", "Recent photo of each pet (ID if separated)"],
  };
  window.BASTION_SCENARIOS = SCENARIOS;

  /* The tools behind the gear room (22 Dec 2026, second room): five short tabs. Adding an item happens on the tag in the room itself
     (room.js, form #b-form, built here so every older link to it still lands on it); a pasted list is under the gear. */
  app.innerHTML = `
    <section class="grid">
      <div class="glass span-12 b-gear">
        <h2>Go-bag and gear</h2>
        <div id="b-sum"></div>
        <div id="b-list" style="margin-top:8px"></div>
        <details class="b-fold" id="b-paste-fold"><summary>Paste a list</summary>
          <p class="stat-s">One item per line: "2x Water filter", "Headlamp", "MRE — 4". They go in the go-bag with no weight until you weigh them.</p>
          <textarea class="ta" id="b-paste" aria-label="Paste a list, one item per line" placeholder="2x Water filter&#10;Headlamp&#10;MRE — 4"></textarea>
          <div class="row-actions" style="margin-top:8px"><button class="btn" id="b-import-list" type="button">Add these</button></div>
        </details>
        <p class="b-reserves"><a class="btn quiet" href="reserves/">Plan water, food and fuel reserves</a></p>
      </div>
      <div class="glass span-12"><h2>Checklists</h2><p class="stat-s">Tick a line once you have looked at the thing itself: how many, what shape it is in, its date. "You may have this" only means a name in your gear matches.</p><div id="b-scen"></div></div>
      <div class="glass span-6">
        <h2>Storm watch</h2>
        <div class="row-actions"><button class="btn quiet small" id="b-season-btn" type="button"></button></div>
        <div id="b-wx" class="stat-s">Asking the weather service for the forecast…</div>
        <details class="b-fold"><summary>What each alert means</summary><div id="b-alerts"></div></details>
      </div>
      <div class="glass span-6">
        <h2>Local risk</h2>
        <div id="b-profile" class="stat-s">Loading the hazards for the mountain…</div>
        <div id="b-kern" style="margin-top:10px"></div>
      </div>
    </section>`;

  const PB_safe_add = (ds, n) => { const d = new Date(ds + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

  function itemMatchesEntry(items, entry) {
    const tokens = entry.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length >= 4 && !["for", "with", "days", "hour", "extra", "your", "that", "half", "area"].includes(w));
    return items.some((it) => {
      const hay = (it.name + " " + it.category).toLowerCase();
      return tokens.some((t) => hay.includes(t));
    });
  }

  /* plain names for the stored kinds and places (the stored values stay as they were) */
  const KIND = { water: "Water", food: "Food", shelter: "Shelter", warmth: "Warmth", power: "Power", light: "Light", medical: "First aid and medicine", tools: "Tools", comms: "Radio and phone", documents: "Papers and cash", other: "Other" };
  const WHERE_S = { bag: "Go-bag", house: "House", car: "Car" };
  const LIST_CAP = 25; let listAll = false, openBoards = null;
  const nice = (ds) => { const d = new Date(ds + "T12:00:00"); return isNaN(d) ? ds : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); };

  function paint() {
    const season = S.get("season", "winter");
    const sb = $("#b-season-btn");
    sb.textContent = season === "winter" ? "Winter: snow and freeze · switch to summer" : "Summer: fire and power cuts · switch to winter";
    sb.onclick = () => { S.set("season", season === "winter" ? "summer" : "winter"); paint(); };

    const list = S.list("items");
    const w = BASTION.totalWeight(list);
    const bagOz = w.byLoc.bag || 0;
    const bagStatus = bagOz > 480 ? `<span class="pill over">over the 30 lb most</span>` : bagOz > 400 ? `<span class="pill soon">over the 25 lb target</span>` : bagOz > 0 ? `<span class="pill">under 25 lb</span>` : "";
    const soon = list.filter((i) => i.expiry && i.expiry <= PB_safe_add(day(), 90));

    const bagTone = bagOz > 480 ? "bad" : bagOz > 400 ? "warn" : "good";
    const bagPct = Math.min(100, (bagOz / 480) * 100);
    $("#b-sum").innerHTML = (list.length ? `<div class="kv total"><span>Everything you have logged</span><b>${list.length} item${list.length === 1 ? "" : "s"}${w.totalOz ? " · " + BASTION.fmtWeight(w.totalOz) : ""}</b></div>` : "")
      + LOCS.map((l) => { const n = list.filter((i) => (i.location || "bag") === l).length; return !n && l !== "bag" ? "" : `<div class="kv"><span>${WHERE_S[l]}${l === "bag" ? " " + bagStatus : ""}</span><b>${n} item${n === 1 ? "" : "s"}${w.byLoc[l] ? " · " + BASTION.fmtWeight(w.byLoc[l]) : ""}</b></div>`
        + (l === "bag" && bagOz > 0 ? `<div class="gauge ${bagTone}" role="img" aria-label="Go-bag weight against the 25 lb target and 30 lb maximum"><div class="gauge-fill" style="width:${bagPct}%"></div><i class="gauge-tick" style="left:${(400 / 480) * 100}%"></i><span class="gauge-cap">25 lb target · 30 lb most</span></div>` : ""); }).join("")
      + (soon.length ? `<div class="kv"><span>Past or within 90 days of its date</span><b>${soon.length}</b></div>` : "");

    for (const it of list) if (window.PB && it.expiry) PB.deadlines.publish({ title: "Expires: " + it.name, date: it.expiry, source: "bastion", kind: "expiry", ref: it.id });

    $("#b-list").innerHTML = list.length ? "" : `<p class="empty">Nothing logged yet. Add the first thing on the tag under the gold button.</p>`;
    /* soonest date first, so what needs you is on top; no more than about five screens until "Show all" */
    const order = [...list].sort((a, b) => (a.expiry || "9999").localeCompare(b.expiry || "9999"));
    const shown = listAll ? order : order.slice(0, LIST_CAP);
    for (const it of shown) {
      const st = !it.expiry ? "" : it.expiry < day() ? `<span class="pill over">expired ${nice(it.expiry)}</span>` : it.expiry <= PB_safe_add(day(), 90) ? `<span class="pill soon">until ${nice(it.expiry)}</span>` : `<span class="pill">until ${nice(it.expiry)}</span>`;
      const rail = !it.expiry ? "div.kv.plate" : it.expiry < day() ? "div.kv.plate.bad" : it.expiry <= PB_safe_add(day(), 90) ? "div.kv.plate.warn" : "div.kv.plate";
      $("#b-list").append(h(rail, { id: "b-it-" + it.id },
        h("span", null, `${it.name} `, h("span.qty", null, `×${it.qty || 1}`), " ", h("span.stat-s", null, [KIND[it.category] || it.category, WHERE_S[it.location || "bag"], it.weightOz ? BASTION.fmtWeight((it.weightOz || 0) * (it.qty || 1)) : ""].filter(Boolean).join(" · "))),
        h("span.b-acts", null, h("span", { html: st }), " ", it.expiry ? h("button.btn.quiet.small", { type: "button", onclick: () => restock(it) }, "Replaced") : h("button.btn.quiet.small", { type: "button", onclick: () => restock(it) }, "Add its date"), " ", h("button.btn.quiet.small", {
          type: "button",
          onclick: () => {
            const prev = S.list("items"); S.remove("items", it.id);
            if (window.PB) PB.deadlines.unpublish("bastion", it.id); paint();
            toast("Removed", 6000, () => { S.set("items", prev); paint(); });
          },
        }, "Remove"))));
    }
    if (order.length > LIST_CAP) $("#b-list").append(h("button.btn.quiet.b-showall", { type: "button", onclick: () => { listAll = !listAll; paint(); } }, listAll ? "Show fewer" : `Show all ${order.length}`));

    const checks = S.get("checks", {});
    $("#b-scen").innerHTML = "";
    for (const [name, entries] of Object.entries(SCENARIOS)) {
      const pct = BASTION.readiness(Object.fromEntries(entries.map((e) => [e, !!(checks[name] || {})[e]])));
      const done = entries.filter((e) => (checks[name] || {})[e]).length;
      const state = pct >= 80 ? "ready" : pct >= 40 ? "partial" : "gap";
      /* one fold per list, the first one not yet done open, so the tab stays short; what you opened stays open as you tick */
      if (!openBoards) { const first = Object.entries(SCENARIOS).find(([n, l]) => l.some((x) => !(checks[n] || {})[x])); openBoards = new Set(first ? [first[0]] : []); }
      const box = h("details.board." + state + (name.startsWith("Red Cross") ? ".baseline" : ""), openBoards.has(name) ? { open: "" } : null,
        h("summary.board-head", null,
          h("h3", null, name),
          h("span.board-meta", null,
            h("span.board-state", null, done === entries.length ? "all checked" : done ? "under way" : "not checked"),
            h("span.board-count", null, `${done} of ${entries.length}`))
        )
      );
      box.addEventListener("toggle", () => { if (box.open) openBoards.add(name); else openBoards.delete(name); });
      for (const e of entries) {
        const matched = itemMatchesEntry(list, e);
        const seasonal = (season === "winter" && /blanket|freeze|chains|warm/i.test(e)) || (season === "summer" && /water|power|evac|map|generator|radio/i.test(e));
        box.append(h("label.check", null,
          h("input", {
            type: "checkbox",
            ...(checks[name] && checks[name][e] ? { checked: "" } : {}),
            onchange: (ev) => {
              const c = S.get("checks", {}); c[name] = c[name] || {}; c[name][e] = ev.target.checked; S.set("checks", c);
              if (window.PB && PB.events) PB.events.publish({ type: "bastion.readiness", pillar: "bastion", title: `${name}: ${e}` });
              paint();
            },
          }),
          " ", e, " ",
          matched ? h("span.pill", { style: "margin-left:4px" }, "you may have this") : null,
          seasonal ? h("span.pill.soon", { style: "margin-left:4px" }, "for " + season) : null
        ));
      }
      $("#b-scen").append(box);
    }
  }

  /* Restocked (22 Dec 2026): an item's date and count could not be changed once added, so a water rotation or a new first-aid kit
     meant removing the item and adding it again, and an expired one stayed red on the list and on the shared calendar until then.
     Restocked takes the new expiry and count in place and moves the calendar date with it. */
  function restock(it) {
    const dialog = h("dialog.b-dialog", { "aria-label": "Restocked" }), status = h("p.stat-s", { role: "status" });
    const exp = h("input", { type: "date", name: "expiry", required: true }), qty = h("input", { type: "number", name: "qty", min: "1", value: String(it.qty || 1) });
    const form = h("form.form", null, h("label.f", null, "Good until", exp), h("label.f", null, "How many now", qty), h("button.btn", { type: "submit" }, "Save"), h("button.btn.quiet", { type: "button", onclick: () => dialog.close() }, "Cancel"));
    form.onsubmit = (e) => {
      e.preventDefault();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(exp.value)) { status.textContent = "Choose the new expiry date."; return; }
      if (exp.value <= day()) { status.textContent = "That date has already passed: check the year."; return; }
      const prev = { expiry: it.expiry || null, qty: it.qty || 1 };
      S.update("items", it.id, { expiry: exp.value, qty: Math.max(1, +qty.value || 1), restocked: [...(Array.isArray(it.restocked) ? it.restocked : []), { was: prev.expiry, at: day() }].slice(-20) });
      dialog.close(); paint();
      if (!document.body.hasAttribute("data-place")) toast(`Restocked: ${it.name} to ${exp.value}`, 6000, () => { S.update("items", it.id, prev); paint(); });
      say({ kind: "replaced", id: it.id, title: prev.expiry ? `${it.name}: replaced` : `${it.name}: dated`, sub: `Good until ${nice(exp.value)}. ${prev.expiry ? "Its date on your calendar moved with it." : "It is on your calendar now."}`, undo: () => { S.update("items", it.id, { ...prev, restocked: it.restocked }); paint(); } });
    };
    dialog.append(h("h2", null, (it.expiry ? "Replaced: " : "Its date: ") + it.name), h("p.stat-s", null, it.expiry ? `The old one was good until ${nice(it.expiry)}. When is the new one good until?` : "When is the new one good until?"), status, form);
    document.body.append(dialog); dialog.addEventListener("close", () => dialog.remove(), { once: true }); dialog.showModal(); try { exp.focus(); } catch (_) {}
  }
  /* Replaced in one tap (22 Dec 2026, second room): when you replaced this item before, the new one is taken to last as long as the last
     one did (from the day you logged that replacement to the date you gave it), and the room says so with Undo and "Change the date".
     With no earlier replacement there is nothing of yours to go by, so it asks for the date. */
  function lastSpan(it) {
    const r = Array.isArray(it.restocked) && it.restocked.length ? it.restocked[it.restocked.length - 1] : null;
    if (!r || !r.at || !it.expiry) return 0;
    const n = Math.round((new Date(it.expiry + "T12:00:00") - new Date(r.at + "T12:00:00")) / 864e5);
    return n >= 14 ? n : 0;
  }
  function replace(it) {
    const span = lastSpan(it); if (!span) return restock(it);
    const to = PB_safe_add(day(), span), prev = { expiry: it.expiry || null, qty: it.qty || 1, restocked: it.restocked };
    S.update("items", it.id, { expiry: to, restocked: [...it.restocked, { was: prev.expiry, at: day() }].slice(-20) }); paint();
    const months = Math.round(span / 30.4);
    say({ kind: "replaced", id: it.id, title: `${it.name}: replaced`, sub: `Good until ${nice(to)}, as long as the last one lasted (${months >= 2 ? months + " months" : span + " days"}). Change the date if this one says otherwise.`, undo: () => { S.update("items", it.id, prev); paint(); }, change: () => { const now = S.list("items").find((x) => x.id === it.id); if (now) restock(now); } });
  }

  /* what you just did, said in the room (room.js reads it into the gold card) and on the tag, with Undo that puts things back exactly */
  let said = null;
  function say(o) {
    said = o ? { ...o, at: Date.now() } : null;
    const line = $("#b-form .b-tag-said");
    if (line) { line.hidden = !said; line.querySelector("span").textContent = said ? `${said.title}. ${said.sub}` : ""; }
    dispatchEvent(new CustomEvent("bastion:said", { detail: said }));
    const mine = said; if (mine) setTimeout(() => { if (said === mine) { said = null; if (line) line.hidden = true; dispatchEvent(new CustomEvent("bastion:said", { detail: null })); } }, 60000);
  }
  function undoSaid() { const o = said; if (!o || !o.undo) return; o.undo(); say(null); toast("Put back as it was"); }

  window.BASTION_APP = {
    items: () => S.list("items"), checks: () => S.get("checks", {}), season: () => S.get("season", "winter"), restock: (id) => { const it = S.list("items").find((x) => x.id === id); if (it) restock(it); },
    replace: (id) => { const it = S.list("items").find((x) => x.id === id); if (it) replace(it); },
    knowsSpan: (id) => { const it = S.list("items").find((x) => x.id === id); return !!(it && lastSpan(it)); },
    said: () => (said && Date.now() - said.at < 60000 ? said : null), undo: undoSaid, nice, KIND, WHERE: WHERE_S,
  };

  /* ---------- the tag on the bench: add an item (22 Dec 2026, second room) ----------
     Three things first (what it is, how many, good until); where it lives, its kind and its weight under More. The kind is told from
     the name unless you pick one. Saving files it exactly as the old form did (same store, same fields). */
  const GUESS = [["water", /water|filter|purif|aquatab|bottle|canteen|jug/i], ["food", /food|mre|meal|\bbars?\b|ration|snack|jerky|can(ned)?\b|rice|beans|oats|pantry/i],
    ["medical", /first.?aid|med|pill|bandage|gauze|tourniquet|aspirin|ibuprofen|inhaler|epi|kit\b.*aid/i], ["light", /headlamp|flashlight|torch|lantern|\blights?\b|glow/i],
    ["power", /batter|charger|power|solar|generator|cable|usb/i], ["warmth", /blanket|jacket|coat|glove|hat|sock|warm|fleece|sleeping bag|layer|thermal|poncho/i],
    ["shelter", /tarp|tent|bivy|shelter|cord|paracord/i], ["comms", /radio|phone|whistle|walkie|ham\b/i], ["documents", /cash|passport|document|papers|license|id card|copies/i],
    ["tools", /knife|multi.?tool|rope|tape|shovel|axe|saw|pliers|wrench|lighter|match|fire/i]];
  const guess = (name) => (GUESS.find(([, re]) => re.test(name)) || ["other"])[0];
  const TAG = document.querySelector("[data-bag-add]");
  if (TAG) TAG.innerHTML = `
    <form class="b-tag-card" id="b-form" autocomplete="off" novalidate>
      <div class="b-tag-head"><h2 class="b-tag-title">Into the go-bag</h2><p class="b-tag-sub">What it is, how many, and when it runs out. The bag on the wall glows as it fills.</p></div>
      <label class="b-cell"><span class="b-cell-k">What it is</span><input name="name" required maxlength="100" enterkeyhint="next"></label>
      <div class="b-two">
        <label class="b-cell"><span class="b-cell-k">How many</span><input name="qty" type="number" min="1" value="1" inputmode="numeric"></label>
        <label class="b-cell"><span class="b-cell-k">Good until</span><input name="expiry" type="date"></label>
      </div>
      <details class="b-tag-more"><summary>More: where it lives, kind, weight</summary>
        <div class="b-two">
          <label class="b-cell"><span class="b-cell-k">Where it lives</span><select name="location">${LOCS.map((l) => `<option value="${l}">${WHERE_S[l]}</option>`).join("")}</select></label>
          <label class="b-cell"><span class="b-cell-k">Kind</span><select name="category"><option value="auto">Tell from the name</option>${CATS.map((c) => `<option value="${c}">${KIND[c]}</option>`).join("")}</select></label>
          <label class="b-cell b-wide"><span class="b-cell-k">Weight of one, in ounces</span><input name="weightOz" type="number" step="0.1" min="0" inputmode="decimal"></label>
        </div>
      </details>
      <div class="b-tag-acts"><button class="b-tag-save" type="submit">Pack it</button><button class="b-tag-paste" type="button">Paste a list</button></div>
      <p class="b-tag-said" role="status" hidden><span></span><button type="button" class="b-tag-undo">Undo</button></p>
    </form>`;
  const F = $("#b-form");
  F.querySelector(".b-tag-undo").onclick = undoSaid;
  F.querySelector(".b-tag-paste").onclick = () => { const t = $("#b-paste"); if (PK.reveal) PK.reveal(t); else t.scrollIntoView(); try { t.focus({ preventScroll: true }); } catch (_) {} };
  F.addEventListener("submit", (e) => {
    e.preventDefault(); const f = F.elements, name = f.name.value.trim();
    if (!name) { toast("What is it? Type its name first."); f.name.focus(); return; }
    const prevList = S.list("items"), loc = f.location.value || "bag", cat = f.category.value === "auto" ? guess(name) : f.category.value, qty = Math.max(1, +f.qty.value || 1);
    const rec = S.add("items", { name, category: cat, location: loc, qty, weightOz: +f.weightOz.value || 0, expiry: f.expiry.value || null });
    F.reset(); f.qty.value = 1; paint();
    const now = S.list("items"), there = now.filter((i) => (i.location || "bag") === loc), oz = BASTION.totalWeight(there).totalOz;
    const where = loc === "bag" ? "in the go-bag" : `in the ${loc}`, n = there.length;
    const weight = loc === "bag" && oz > 480 ? `, ${BASTION.fmtWeight(oz)}: over the 30 lb most` : loc === "bag" && oz > 400 ? `, ${BASTION.fmtWeight(oz)}: over the 25 lb target` : oz ? `, ${BASTION.fmtWeight(oz)}` : "";
    say({ kind: "packed", id: rec.id, loc, title: `${name}${qty > 1 ? " ×" + qty : ""} is ${where}`,
      sub: `${loc === "bag" ? "The go-bag" : "The " + loc} holds ${n} item${n === 1 ? "" : "s"}${weight}. ${!rec.expiry ? "No date given, so it is not on your calendar." : rec.expiry < day() ? `Its date, ${nice(rec.expiry)}, has already passed, so the cans by the bench light red for it.` : `Good until ${nice(rec.expiry)}: it is on your calendar.`} Filed under ${KIND[cat].toLowerCase()}.`,
      undo: () => { S.set("items", prevList); if (window.PB) PB.deadlines.unpublish("bastion", rec.id); paint(); } });
  });
  $("#b-import-list").onclick = () => {
    const rows = BASTION.parseImport($("#b-paste").value);
    if (!rows.length) { toast("Nothing to import"); return; }
    const prevList = S.list("items"), text = $("#b-paste").value, made = [];
    for (const r of rows) made.push(S.add("items", { name: r.name, qty: r.qty, category: "other", location: "bag", weightOz: 0, expiry: null }).id);
    $("#b-paste").value = ""; paint();
    say({ kind: "packed", loc: "bag", title: `${rows.length} item${rows.length === 1 ? "" : "s"} added to the go-bag`, sub: "Give each one its date when you can: tap Add its date next to it in the list.", undo: () => { S.set("items", prevList); if (window.PB) made.forEach((id) => PB.deadlines.unpublish("bastion", id)); $("#b-paste").value = text; paint(); } });
  };
  $("#export").onclick = () => download(`bastion_${day()}.json`, S.dump());
  $("#import").onclick = async () => { const f = await pickFile(); if (!f) return; try { S.load(JSON.parse(await f.text())); toast("Imported"); paint(); } catch (e) { toast(e.message); } };

  if (window.BASTION_ALERTS) {
    $("#b-alerts").innerHTML = window.BASTION_ALERTS.map((a) =>
      `<div class="kv"><span><b>${esc(a.a)}</b><br><span class="stat-s">${esc(a.d)}</span></span>${a.n != null ? `<b>${a.n} recent</b>` : ""}</div>`
    ).join("");
  }

  /* BAS-GEM-04 (2026-11-17): Kern County alert stack, from Gemini's
     bastion_gemini_kern-alerts_20261116-2040.md. The guide's honest core: it does NOT
     know Joseph's Genasys zone — it tells him to look it up. The card therefore links
     the lookup instead of inventing a KCF- code. (Odyssey's checklist carries the
     drop's KCF-114 assertion flagged unconfirmed.) Rendered unconditionally so the
     links survive a readiness.json failure (§H offline behavior). */
  const kernBox = $("#b-kern");
  if (kernBox) kernBox.innerHTML = `<div class="kv"><span><b>ReadyKern</b> — Kern County's emergency alert system (calls, texts, email)</span><a class="stat-s" href="https://www.kerncounty.com/emergency/readykern" target="_blank" rel="noopener">sign up ↗</a></div>
    <div class="kv"><span><b>Genasys Protect</b> — look up your evacuation zone (KCF-…) for your home address and save it here once known</span><a class="stat-s" href="https://protect.genasys.com" target="_blank" rel="noopener">zone lookup ↗</a></div>
    <div class="kv"><span><b>Caltrans QuickMap</b> — live chain control + closures for I-5 Tejon Pass</span><a class="stat-s" href="https://quickmap.dot.ca.gov" target="_blank" rel="noopener">quickmap ↗</a></div>
    <div class="kv"><span><b>SCE PSPS</b> — outage alerts arrive ahead of shutoffs (roughly 48h / 24h / 1–4h notices)</span><a class="stat-s" href="https://www.sce.com/outage-center" target="_blank" rel="noopener">sce ↗</a></div>`;

  fetch("./data/readiness.json").then((r) => (r.ok ? r.json() : null)).then((d) => {
    if (!d) return;
    const p = d.place || {};
    const here = (PK.devicePlace && PK.devicePlace()) || null;
    $("#b-profile").innerHTML = `<div class="kv"><span>Location</span><b>${esc(here ? here.label : "Not saved yet")}</b></div>
      <div class="kv"><span>Weather service zones</span><b>${esc((p.nws && p.nws.forecast_zone) || "CAZ336")} / ${esc((p.nws && p.nws.fire_zone) || "CAZ597")}</b></div>
      ${(d.risk_profile || []).map((r) => { const tone = /^high/i.test(r.level) ? "bad" : /^med/i.test(r.level) ? "warn" : ""; return `<div class="kv risk ${tone}"><span><b>${esc(r.hazard)}</b><br><span class="stat-s">${esc(r.evidence.slice(0, 100))}</span></span><b class="risk-level">${esc(r.level)}</b></div>`; }).join("")}`;
  }).catch(() => {});

  /* The storm check (Claude, 2026-12-07; State Board "a winter-storm readiness check tied to the live weather"): when the next three days of
     the NWS forecast say snow, ice, freezing or a storm, or a winter, wind or flood alert is active, list what to check from the gear and the
     prep lists here, ticked or not. Nothing is stored; it reads the same checks and items as the lists below. */
  const STORM_WORDS = /snow|blizzard|ice|icy|freezing|sleet|thunderstorm|storm|high wind|heavy rain|flood/i;
  const STORM_ALERTS = /winter|blizzard|ice storm|freeze|frost|wind chill|high wind|wind advisory|flood|storm/i;
  const PREP = /chain|scraper|blanket|freeze|pipe|propane|heat|generator|power station|flashlight|lantern|batter|fuel|water|pantry|jumper|warm layer|radio/i;
  function stormCheck(periods, alerts) {
    const hits = periods.filter((p) => STORM_WORDS.test(`${p.shortForecast || ""} ${p.detailedForecast || ""}`));
    const warn = alerts.map((a) => a.properties.event).filter((e) => STORM_ALERTS.test(e || ""));
    if (!hits.length && !warn.length) return `<div class="kv" style="margin-top:8px"><span>Storm check</span><b>Nothing stormy in the next few days</b></div>`;
    const why = warn.length ? warn.join(", ") : hits.map((p) => `${p.name}: ${p.shortForecast}`).slice(0, 2).join("; ");
    const checks = S.get("checks", {}), rows = [];
    for (const name of ["House shelter-in", "Car kit", "72-hour bag"]) for (const e of SCENARIOS[name] || []) if (PREP.test(e)) rows.push({ what: e, where: name, ok: !!(checks[name] || {})[e] });
    const gear = S.list("items").filter((it) => ["warmth", "light", "power"].includes(it.category));
    const open = rows.filter((r) => !r.ok).length;
    return `<div class="board ${open ? "partial" : "ready"}" style="margin-top:10px"><div class="board-head"><h3>Storm check</h3><span class="board-meta"><span class="board-count">${rows.length - open} / ${rows.length} ticked</span></span></div>
      <p class="stat-s">${esc(why)}</p>
      ${rows.map((r) => `<div class="kv"><span>${r.ok ? "✓" : "○"} ${esc(r.what)}</span><b class="stat-s">${esc(r.where)}</b></div>`).join("")}
      ${gear.length ? `<p class="stat-s" style="margin-top:6px">Your warmth, light and power gear: ${gear.map((it) => esc(it.name + (it.location ? " (" + it.location + ")" : ""))).join(", ")}</p>` : ""}</div>`;
  }

  (async () => {
    const el = $("#b-wx");
    const place = PK.devicePlace && PK.devicePlace();
    if (!place) { el.textContent = "Save where you live in the storm sheet on the Prometheus home page, and the forecast for the mountain shows here."; return; }
    try {
      const point = `${place.lat},${place.lon}`;
      const pt = await (await fetch(`https://api.weather.gov/points/${point}`, { headers: { Accept: "application/geo+json" } })).json();
      const [fc, al] = await Promise.all([
        fetch(pt.properties.forecast, { headers: { Accept: "application/geo+json" } }).then((r) => r.json()),
        fetch(`https://api.weather.gov/alerts/active?point=${point}`, { headers: { Accept: "application/geo+json" } }).then((r) => r.json()),
      ]);
      const periods = (fc.properties.periods || []).slice(0, 4);
      const alerts = al.features || [];
      /* BAS-GEM-04 shared weather cache (2026-11-17): prometheus.shared.wx, 15-minute
         freshness by convention — readers (Hearth's temp check) judge staleness from
         fetchedAt. Written here and by Aether's telemetry fetch. */
      try {
        const p0 = periods[0] || {};
        const windNums = String(p0.windSpeed || "").match(/\d+/g) || [];
        localStorage.setItem("prometheus.shared.wx", JSON.stringify({
          fetchedAt: new Date().toISOString(),
          tempF: typeof p0.temperature === "number" ? p0.temperature : null,
          windMph: windNums.length ? Math.max(...windNums.map(Number)) : null,
          alerts: alerts.map((a) => a.properties.event),
        }));
      } catch (_) {}
      el.innerHTML = (alerts.length ? alerts.map((a) => `<div class="kv"><span><b>${esc(a.properties.event)}</b> — ${esc(a.properties.headline || "")}</span></div>`).join("") : `<div class="kv"><span>Weather alerts out now</span><b>None</b></div>`)
        + periods.map((p) => `<div class="kv"><span>${esc(p.name)}</span><b>${p.temperature}°${p.temperatureUnit} · ${esc(p.shortForecast)}</b></div>`).join("")
        + `<div class="stat-s" style="margin-top:6px">The weather service, asked at ${new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</div>`
        + stormCheck((fc.properties.periods || []).slice(0, 6), alerts);
    } catch (_) {
      el.textContent = "The weather service can't be reached right now. Your gear and checklists still work.";
    }
  })();

  paint();
})();
