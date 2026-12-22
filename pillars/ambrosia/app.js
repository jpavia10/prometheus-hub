/* Ambrosia · Kitchen (V4.2): keep a recipe's original quantities, scale a copy and follow the steps in cooking mode.
   Recipes live in prometheus.ambrosia.recipes; an original is never changed by scaling (the copy says what it came from). Cooking
   mode is one step at a time in large type, with the ingredients to tick, timers read from the step, the screen kept awake, and
   the step, ticks and running timers saved in prometheus.ambrosia.cooking so a reload or a visit comes back to the same step. It
   cooks his own recipes and the dishes in the book alike (cookbook.js: ids that begin "book-", at the size chosen). Timers go on when
   the stove is left: they are kept as the moment they end, so a phone that slept is still right.
   Room actions: the cookbook #recipes, the oven #cook, the bread board #scale. */
(function () {
  "use strict";
  const { $, h, toast, store } = PK;
  const R = window.AMBROSIA_RECIPES;
  const S = store("ambrosia"), app = $("#app");
  const BOOK = window.AMBROSIA_COOKBOOK;
  const recipes = () => S.list("recipes"), mine = (id) => recipes().find((r) => r.id === id);
  const byId = (id, serves) => { const d = BOOK && /^book-/.test(id || "") && BOOK.byId(id.slice(5)); return d ? BOOK.asRecipe(R, d, serves) : mine(id); };
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cooking = () => { const c = S.get("cooking", null); return c && byId(c.id, c.serves) ? c : null; };

  app.innerHTML = `
    <div class="tabs" role="tablist" aria-label="Ambrosia">
      <button class="tab" type="button" role="tab" data-tab="recipes" aria-selected="true">Recipes</button>
      <button class="tab" type="button" role="tab" data-tab="new" aria-selected="false">Write a recipe</button>
    </div>
    <section id="am-recipes" class="am-pane" role="tabpanel" aria-label="Recipes"></section>
    <section id="am-new" class="am-pane" role="tabpanel" aria-label="Write a recipe" hidden></section>`;
  let tab = "recipes", openId = null, scaling = false, editing = null;
  function switchTab(next, quiet) {
    tab = next;
    app.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === next)));
    $("#am-recipes").hidden = next !== "recipes"; $("#am-new").hidden = next !== "new";
    if (!quiet && !cook && location.hash !== (next === "recipes" && openId ? "#recipe=" + openId : "#" + next)) history.replaceState(null, "", next === "recipes" && openId ? "#recipe=" + openId : "#" + next);
    paint();
  }
  app.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => { if (b.dataset.tab === "recipes") { openId = null; scaling = false; } if (b.dataset.tab === "new") editing = null; switchTab(b.dataset.tab); }));
  function paint() { if (tab === "recipes") paintRecipes(); else paintForm(); }
  const open = (id, sc) => { openId = id; scaling = !!sc; tab = "recipes"; history.replaceState(null, "", "#recipe=" + id); switchTab("recipes"); };

  /* ---------- write or edit a recipe ---------- */
  function paintForm() {
    const r = editing && mine(editing);
    const f = h("form.glass.am-form", { id: "am-form", onsubmit: (e) => {
      e.preventDefault();
      const o = Object.fromEntries(new FormData(f).entries());
      if (r && r.scaledFrom) { o.scaledFrom = r.scaledFrom; o.factor = r.factor; }
      const res = R.recipe(o, r && r.id); if (res.error) { toast(res.error); return; }
      if (!r && recipes().length >= R.LIMIT.recipes) { toast(`The box holds up to ${R.LIMIT.recipes} recipes.`); return; }
      S.set("recipes", r ? recipes().map((x) => (x.id === r.id ? { ...res.recipe, at: r.at } : x)) : recipes().concat(res.recipe));
      toast(r ? "Saved." : `“${res.recipe.title}” is in the box.`); editing = null; open(res.recipe.id);
    } },
      h("h2.am-h", null, r ? `Edit “${r.title}”` : "Write a recipe"),
      h("div.am-fields", null,
        h("label.f", null, "Title", h("input", { name: "title", required: "", maxlength: String(R.LIMIT.title), value: r ? r.title : "", placeholder: "Soda bread" })),
        h("label.f", null, "Serves", h("input", { name: "serves", type: "number", min: "1", max: "200", inputmode: "numeric", value: r && r.serves ? String(r.serves) : "" })),
        h("label.f.wide", null, "Ingredients, one per line", h("textarea.ta", { name: "ingredients", rows: "8", placeholder: "2 1/2 cups flour\n1 tsp baking soda\n1½ cups buttermilk" }, r ? r.ingredients.join("\n") : "")),
        h("label.f.wide", null, "Steps, one per line", h("textarea.ta", { name: "steps", rows: "8", placeholder: "Heat the oven to 200 °C.\nMix the dry ingredients.\nBake for 30 minutes." }, r ? r.steps.join("\n") : "")),
        h("label.f", null, "Source (optional)", h("input", { name: "source", maxlength: String(R.LIMIT.title), value: r ? r.source : "" })),
        h("label.f.wide", null, "Notes (optional)", h("textarea.ta", { name: "notes", rows: "2" }, r ? r.notes : ""))),
      h("p.fine", null, "Quantities are kept exactly as you write them. Scaling makes a separate copy."),
      h("div.am-acts", null, h("button.btn", { type: "submit", id: "am-save" }, r ? "Save" : "Keep the recipe"), r ? h("button.btn.quiet", { type: "button", onclick: () => { editing = null; open(r.id); } }, "Cancel") : null));
    $("#am-new").replaceChildren(f);
  }

  /* ---------- the box and one recipe ---------- */
  function paintRecipes() {
    const box = $("#am-recipes"), r = openId && mine(openId);
    if (r) { box.replaceChildren(view(r)); return; }
    openId = null;
    const list = recipes().slice().sort((a, b) => a.title.localeCompare(b.title)), c = cooking();
    box.replaceChildren(
      ...(c ? [h("div.glass.am-resume", null, h("p", null, `You were cooking “${byId(c.id, c.serves).title}”, step ${c.step + 1} of ${byId(c.id, c.serves).steps.length}.`), h("button.btn", { type: "button", id: "am-resume", onclick: () => openCook(c.id) }, "Back to the stove"))] : []),
      list.length ? h("ul.am-list", null, ...list.map((x) => h("li", null, h("button.glass.am-card", { type: "button", "data-recipe": x.id, onclick: () => open(x.id) },
        h("b", null, x.title), h("span.fine", null, `${x.serves ? `Serves ${x.serves} · ` : ""}${x.ingredients.length} ingredients · ${x.steps.length} steps`),
        x.scaledFrom ? h("span.am-badge", null, `Scaled copy ×${x.factor}`) : h("span.am-badge.orig", null, "Original")))))
        : h("div.glass.am-empty", null, h("p", null, "A family recipe goes here, in your own words and amounts. Then cook it from this page like any other."), h("button.btn", { type: "button", onclick: () => switchTab("new") }, "Write a recipe")));
  }
  function view(r) {
    const from = r.scaledFrom && mine(r.scaledFrom);
    const scaleBox = scaling ? scaler(r) : null;
    return h("div.am-view", null,
      h("div.glass.am-vhead", null,
        h("button.btn.quiet.small", { type: "button", id: "am-back", onclick: () => { openId = null; scaling = false; history.replaceState(null, "", "#recipes"); paint(); } }, "‹ All recipes"),
        h("h2.am-title", null, r.title),
        h("p.fine", null, [r.serves && `Serves ${r.serves}`, r.source && `From ${r.source}`].filter(Boolean).join(" · ") || " "),
        r.scaledFrom ? h("p.am-copynote", null, `A scaled copy ×${r.factor}${from ? ` of “${from.title}”` : ""}. `, from ? h("button.btn.quiet.small", { type: "button", onclick: () => open(from.id) }, "Open the original") : null) : h("p.am-copynote.orig", null, "The original: scaling never changes these quantities."),
        h("div.am-acts", null,
          h("button.btn", { type: "button", id: "am-cook", onclick: () => openCook(r.id) }, "Cook"),
          h("button.btn.quiet", { type: "button", id: "am-scale", "aria-expanded": String(scaling), onclick: () => { scaling = !scaling; paint(); } }, "Scale a copy"),
          h("button.btn.quiet", { type: "button", onclick: () => { editing = r.id; switchTab("new"); } }, "Edit"),
          h("button.btn.quiet", { type: "button", onclick: () => removeRecipe(r) }, "Remove"))),
      scaleBox,
      h("div.am-cols", null,
        h("section.glass.am-ings", null, h("h3.am-h", null, "Ingredients"), h("ul", null, ...r.ingredients.map((l) => h("li", null, l)))),
        h("section.glass.am-steps", null, h("h3.am-h", null, "Steps"), h("ol", null, ...r.steps.map((l) => h("li", null, l))))),
      r.notes ? h("section.glass.am-notes", null, h("h3.am-h", null, "Notes"), h("p", null, r.notes)) : null);
  }
  function scaler(r) {
    let by = r.serves ? { serves: r.serves * 2 } : { factor: 2 };
    const out = h("ul.am-preview"), err = h("p.am-err", { role: "status" });
    const input = h("input", { type: "number", id: "am-by", min: "0.25", step: r.serves ? "1" : "0.25", value: String(r.serves ? r.serves * 2 : 2), inputmode: "decimal", "aria-label": r.serves ? "Serves" : "Times" });
    const render = () => {
      const v = +input.value; by = r.serves ? { serves: v } : { factor: v };
      const s = R.scale(r, by); err.textContent = s.error || "";
      out.replaceChildren(...(s.error ? [] : r.ingredients.map((l, i) => h("li", null, h("span.am-was", null, l), h("span.am-arrow", { "aria-hidden": "true" }, "→"), h("b", null, s.copy.ingredients[i])))));
      keep.disabled = !!s.error;
    };
    const keep = h("button.btn", { type: "button", id: "am-keepcopy", onclick: () => { const s = R.scale(r, by); if (s.error) return; S.set("recipes", recipes().concat(s.copy)); toast(`Kept “${s.copy.title}”. The original is unchanged.`); open(s.copy.id); } }, "Keep this copy");
    input.addEventListener("input", render);
    const quick = h("div.am-acts", null, ...[0.5, 2, 3].map((k) => h("button.btn.quiet.small", { type: "button", onclick: () => { input.value = String(r.serves ? Math.max(1, Math.round(r.serves * k)) : k); render(); } }, k === 0.5 ? "Half" : `×${k}`)));
    const box = h("section.glass.am-scaler", null, h("h3.am-h", null, "Scale a copy"), h("label.am-bylab", null, r.serves ? "Serves" : "Times as much", input), quick, out, err, h("div.am-acts", null, keep, h("button.btn.quiet", { type: "button", onclick: () => { scaling = false; paint(); } }, "Cancel")));
    render();
    return box;
  }
  function removeRecipe(r) {
    const before = recipes(), wasCooking = S.get("cooking", null);
    S.set("recipes", before.filter((x) => x.id !== r.id)); if (wasCooking && wasCooking.id === r.id) S.set("cooking", null);
    openId = null; scaling = false; history.replaceState(null, "", "#recipes"); paint();
    const bar = h("div.am-undo", { role: "status" }, h("span", null, `Removed “${r.title}”.`), h("button.btn.small", { type: "button", onclick: () => { S.set("recipes", before); if (wasCooking) S.set("cooking", wasCooking); bar.remove(); open(r.id); } }, "Undo"));
    document.body.append(bar); setTimeout(() => bar.remove(), 9000);
  }

  /* ---------- cooking mode ---------- */
  let cook = null, wake = null, tick = 0;
  const stage = h("div.am-cook", { role: "dialog", "aria-modal": "true", "aria-label": "Cooking", hidden: "", tabindex: "-1" }), bar = h("div.am-cprog", { "aria-hidden": "true" }), pill = h("button.am-pill", { type: "button", hidden: "", onclick: () => { const c = cooking(); if (c) openCook(c.id); } });
  const stepText = h("p.am-step", { "aria-live": "polite" }), stepNo = h("p.am-stepno"), guide = h("p.am-cguide", { hidden: "" }), timerRow = h("div.am-timers"), running = h("ul.am-running"), ingList = h("ul.am-tick");
  const prev = h("button.btn.quiet.am-nav", { type: "button", onclick: () => go(-1) }, "‹ Back"), next = h("button.btn.am-nav", { type: "button", id: "am-next", onclick: () => go(1) }, "Next ›");
  const ingBox = h("details.am-ingbox", null, h("summary", null, "Ingredients"), ingList);
  stage.append(h("div.am-cbar", null, h("b.am-ctitle"), h("button.btn.quiet.small", { type: "button", id: "am-leave", onclick: () => closeCook() }, "Close")), bar,
    h("div.am-cmain", null, stepNo, stepText, guide, timerRow, running), h("div.am-cfoot", null, ingBox, h("div.am-navs", null, prev, next)));
  document.body.append(stage, pill);
  const saveCook = () => S.set("cooking", cook);
  async function lock(on) {
    try { if (on && "wakeLock" in navigator && !wake) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => { wake = null; }); } else if (!on && wake) { await wake.release(); wake = null; } } catch (_) { wake = null; }
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && cook) lock(true); });
  function openCook(id, serves) {
    const c = cooking(), same = c && c.id === id; if (same && serves) c.serves = serves; const r = byId(id, same ? c.serves : serves); if (!r) return;
    cook = same ? c : { id, ...(r.book ? { serves: r.serves } : {}), step: 0, ticked: [], timers: c ? c.timers.filter((t) => t.ends > Date.now()).map((t) => ({ ...t, from: t.from || byId(c.id, c.serves).title })) : [] };
    if (c && !same && c.step > 0) toast(`${byId(c.id, c.serves).title} is put aside.`, 7000, () => { S.set("cooking", c); openCook(c.id); });
    saveCook(); stage.hidden = false; document.body.classList.add("am-cooking");
    if (location.hash !== "#cook") history.replaceState(null, "", "#cook");
    stage.querySelector(".am-ctitle").textContent = r.title + (r.scaledFrom && !/\((for |×)/.test(r.title) ? ` (×${r.factor})` : "");
    paintCook(); lock(true); stage.focus({ preventScroll: true });
    ticking();
  }
  function closeCook() {
    stage.hidden = true; document.body.classList.remove("am-cooking"); lock(false);
    const id = cook && cook.id; cook = null; ticking();
    if (id && mine(id)) { open(id); const b = $("#am-cook"); if (b) b.focus({ preventScroll: true }); }
    else { history.replaceState(null, "", location.pathname + location.search); paint(); const b = $(".place-go"); if (b) b.focus({ preventScroll: true }); }
  }
  /* the clock runs while anything is cooking, on the stove's page or off it */
  function ticking() { const c = cook || cooking(), on = !!(c && (cook || c.timers.length)); if (on && !tick) tick = setInterval(paintTimers, 500); if (!on && tick) { clearInterval(tick); tick = 0; } paintTimers(); }
  function go(d) {
    const r = byId(cook.id, cook.serves), n = Math.max(0, Math.min(r.steps.length - 1, cook.step + d));
    if (n === cook.step && d > 0) {
      const was = cook; S.set("cooking", null); S.set("made", S.list("made").filter((x) => x.id !== was.id).concat({ id: was.id, on: PK.day() }).slice(-60)); cook = null; stage.hidden = true; document.body.classList.remove("am-cooking"); lock(false); ticking();
      if (mine(was.id)) open(was.id); else { history.replaceState(null, "", location.pathname + location.search); paint(); }
      toast("Enjoy it.", 7000, () => { S.set("cooking", was); openCook(was.id); }); return;
    }
    cook.step = n; saveCook(); paintCook();
  }
  function paintCook() {
    const r = byId(cook.id, cook.serves), s = r.steps[cook.step];
    bar.replaceChildren(...r.steps.map((_, i) => h("i" + (i < cook.step ? ".done" : i === cook.step ? ".on" : ""))));
    stepNo.textContent = `Step ${cook.step + 1} of ${r.steps.length}`; stepText.textContent = s;
    prev.disabled = cook.step === 0; next.textContent = cook.step === r.steps.length - 1 ? "Finish" : "Next ›";
    /* where a step names a safe temperature, the page says what kind of number it is and where the official one lives */
    const temp = r.book && BOOK.byId(r.book).safe && /\b(145|160|165)°F/.test(s) && !/oven/i.test(s); guide.hidden = !temp; if (temp) guide.replaceChildren("General guidance. The official number: ", h("a", { href: BOOK.SEE.temps.url, target: "_blank", rel: "noopener" }, BOOK.SEE.temps.title), ".");
    timerRow.replaceChildren(...R.timers(s).map((t) => h("button.btn.quiet.am-timerbtn", { type: "button", onclick: () => { ready(); cook.timers.push({ label: t.label, step: cook.step, ends: Date.now() + t.seconds * 1000 }); saveCook(); ticking(); } }, `Start a ${span(t.seconds)} timer`)));
    ingList.replaceChildren(...r.ingredients.map((l, i) => h("li", null, h("label", null, h("input", { type: "checkbox", checked: cook.ticked.includes(i) ? "" : null, onchange: (e) => { cook.ticked = e.target.checked ? cook.ticked.concat(i) : cook.ticked.filter((x) => x !== i); saveCook(); } }), l))));
    paintTimers();
  }
  /* span(1500) -> "25-minute", span(5400) -> "90-minute", span(3600) -> "1-hour", span(45) -> "45-second" */
  const span = (s) => s % 3600 === 0 ? `${s / 3600}-hour` : s % 60 === 0 ? `${s / 60}-minute` : s > 120 ? `${Math.round(s / 60)}-minute` : `${s}-second`;
  /* a small bell, three times. The sound is opened by the tap that starts the timer, so a phone lets it ring later. */
  const rung = new Set(); let ac = null;
  function ready() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== "running") ac.resume(); } catch (_) { ac = null; } }
  document.addEventListener("pointerdown", () => { if (tick) ready(); }, { passive: true });
  function chime() {
    ready(); if (ac) try { for (let k = 0; k < 3; k++) for (const [f, v, d] of [[1174.7, 0.26, 1.5], [1761, 0.11, 1], [2637, 0.05, 0.5]]) { const t = ac.currentTime + 0.05 + k * 0.85, o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.05); } } catch (_) { /* no sound here: the words and the buzz still come */ }
    if (navigator.vibrate) navigator.vibrate([220, 120, 220, 120, 420]);
  }
  function paintTimers() {
    const c = cook || cooking(), now = Date.now(); if (!c) { pill.hidden = true; return; }
    for (const t of c.timers) { const key = t.ends + ":" + t.label; if (t.ends <= now && !t.rung && !rung.has(key)) { rung.add(key); t.rung = true; S.set("cooking", c); if (now - t.ends < 36e5) { chime(); toast(`Time's up: ${t.label}${t.from ? `, ${t.from}` : ` (step ${t.step + 1})`}.`); } } }
    if (cook) running.replaceChildren(...cook.timers.map((t, i) => { const left = (t.ends - now) / 1000, done = left <= 0; return h("li.am-timer" + (done ? ".done" : ""), null, h("span", null, `${t.from || `Step ${t.step + 1}`} · ${t.label}`), h("b", null, done ? "Done" : R.clock(left)), h("button.btn.quiet.small", { type: "button", "aria-label": `Clear the ${t.label} timer`, onclick: () => { cook.timers.splice(i, 1); saveCook(); paintTimers(); } }, "×")); }));
    const next = c.timers.filter((t) => t.ends > now).sort((a, b) => a.ends - b.ends)[0], late = c.timers.find((t) => t.ends <= now); pill.hidden = !!cook || !(next || late);
    if (!pill.hidden) { const t = next ? `${R.clock((next.ends - now) / 1000)}  ${byId(c.id, c.serves).title}` : `Time's up  ${byId(c.id, c.serves).title}`; if (pill.textContent !== t) pill.textContent = t; }
  }
  stage.addEventListener("keydown", (e) => {
    if (e.target.closest("input, summary")) return;
    if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") { e.preventDefault(); go(1); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); go(-1); }
    else if (e.key === "Escape") { e.preventDefault(); closeCook(); }
  });
  let sx = null; stage.addEventListener("pointerdown", (e) => { sx = e.pointerType === "mouse" || e.target.closest("button, input, summary, label") ? null : [e.clientX, e.clientY]; }); stage.addEventListener("pointerup", (e) => { if (!sx) return; const dx = e.clientX - sx[0], dy = e.clientY - sx[1]; sx = null; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1); });

  /* ---------- export and import ---------- */
  $("#am-export").addEventListener("click", () => {
    const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify(R.envelope(recipes()), null, 1)], { type: "application/json" })), download: `ambrosia-recipes-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.append(a); a.click(); a.remove();
  });
  $("#am-import").addEventListener("click", async () => {
    const f = await PK.pickFile(); if (!f) return;
    let file; try { file = JSON.parse(await f.text()); } catch (_) { toast("That isn't an Ambrosia recipes file."); return; }
    const p = R.plan(recipes(), file); if (p.error) { toast(p.error); return; }
    if (!p.add.length) { toast("Every recipe in that file is already here."); return; }
    if (!confirm(`Add ${p.add.length} recipes? The ${p.kept} here are kept as they are.`)) return;
    S.set("recipes", recipes().concat(p.add)); paint(); toast("Imported.");
  });

  /* ---------- arriving ---------- */
  function route() {
    const hsh = location.hash, m = /^#recipe=([\w-]+)$/.exec(hsh), c = cooking();
    if (hsh === "#cook") { if (c) { openCook(c.id); return; } const any = recipes()[0]; if (any) openId = any.id; switchTab("recipes"); history.replaceState(null, "", location.pathname + location.search); requestAnimationFrame(() => { scrollTo(0, 0); const b = $(".place-go"); if (b) b.focus({ preventScroll: true }); }); return; }   /* nothing on the stove: the book is open on the counter */
    if (cook) closeCook();
    if (m && mine(m[1])) { openId = m[1]; switchTab("recipes"); }
    else if (hsh === "#scale") { const id = openId || (c && c.id) || (recipes().find((r) => !r.scaledFrom) || {}).id; if (id) open(id, true); else { switchTab("new"); toast("Write a recipe first; then scale a copy of it."); } }
    else if (hsh === "#new") switchTab("new");
    else if (/^#(dish=|shopping)/.test(hsh)) { switchTab("recipes", true); return; }      /* a page of the book: shelf.js */
    else { openId = null; switchTab("recipes", !hsh); }
    if (hsh && hsh !== "#cook") app.scrollIntoView({ block: "start", behavior: reduce() ? "auto" : "smooth" });
  }
  window.addEventListener("hashchange", route);
  try {
    const ref = document.referrer ? new URL(document.referrer) : null;
    if (ref && ref.origin === location.origin && /\/city-atlas\/interiors\//.test(ref.pathname)) {
      const bar = document.querySelector(".bar");
      if (bar) bar.insertBefore(h("a.back.am-room", { href: ref.href }, "The bread oven"), bar.querySelector(".back"));
    }
  } catch (_) { /* no referrer */ }
  window.AMBROSIA = { recipes, get cook() { return cook; }, open, openCook, cooking, byId, S, write: () => { editing = null; switchTab("new"); app.scrollIntoView({ block: "start", behavior: reduce() ? "auto" : "smooth" }); }, keep: (r) => { S.set("recipes", recipes().concat(r)); } };
  route(); ticking();
})();
