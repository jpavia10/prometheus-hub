/* Ambrosia's shelves (21 Dec 2026): what to cook, and what to buy for it. A dish opens as a page out of the painted book: made for as many
   people as you say, its ingredients to tick, and the button that takes it to the stove (app.js). Dishes put on the list become one
   shopping list, by aisle, with the same thing from two dishes added up. Records: prometheus.ambrosia.shopping (dishes, ticks, extras),
   .sizes (how many you cook each for) and .made (what you finished, and when). */
(function () {
  "use strict";
  const A = window.AMBROSIA, B = window.AMBROSIA_COOKBOOK, R = window.AMBROSIA_RECIPES, K = window.AMBROSIA_INK, h = PK.h; if (!A || !B || !K || !PK.place) return;
  const S = A.S, app = document.getElementById("app"), now0 = new Date(), hour = now0.getHours(), month = now0.getMonth(), cold = month >= 10 || month <= 2, dayNo = Math.floor((Date.now() - now0.getTimezoneOffset() * 6e4) / 864e5);
  const calm = () => (PK.reduced && PK.reduced() ? "auto" : "smooth"), LEAD = B.order(hour, month, dayNo), C = {}; let PL = null, shown = null, picked = [];
  const sizes = () => S.get("sizes", {}) || {}, size = (d) => Math.max(1, Math.min(48, +sizes()[d.id] || d.serves));
  const list = () => ({ dishes: [], ticked: [], extra: [], ...(S.get("shopping", {}) || {}) }), put = (o) => S.set("shopping", { ...list(), ...o });

  /* ---------- one shape for a dish of the book and a recipe of his ---------- */
  const card = (d) => ({ id: "book-" + d.id, d, title: d.title, short: d.short, art: d.id, line: `${B.span(d.t).replace(/^o/, "O")} · ${d.makes ? `makes ${d.makes}` : `serves ${size(d)}`}`, why: d.why, verb: d.on[0] === "bake" || d.on[0] === "snack" || d.id === "oats" || d.id === "hotchocolate" ? "Make" : "Cook" });
  const ownCard = (r) => ({ id: r.id, r, title: r.title, short: r.title.length < 18 ? r.title.toLowerCase() : "this", art: K.like(r.title), line: `${r.serves ? `Serves ${r.serves} · ` : ""}${r.steps.length} step${r.steps.length === 1 ? "" : "s"}`, why: r.source ? "From " + r.source : "Yours", verb: "Cook" });
  C.lines = (c) => (c.d ? B.amounts(R, c.d, size(c.d)).map((a) => `${a.amt} ${a.unit || B.ING[a.key][2] === undefined || a.qty > 1 ? a.name : B.ING[a.key][2] || a.name}`) : c.r.ingredients);
  C.first = (c) => (c.d ? B.steps(R, c.d, size(c.d))[0].text : c.r.steps[0]);
  C.key = (c) => c.id + "|" + (c.d ? size(c.d) : c.r.title + c.r.ingredients.length + (c.r.serves || ""));
  C.order = () => { const own = A.recipes().slice(-12).reverse().map(ownCard), all = LEAD.map(card), k = A.cooking(), on = k && (own.find((c) => c.id === k.id) || all.find((c) => c.id === k.id)); const out = [...all.slice(0, 3), ...own, ...all.slice(3)]; return on ? [on, ...out.filter((c) => c.id !== on.id)] : out; };
  C.show = (c) => { shown = c.id; if (PL) PL.refresh(); };
  C.showing = () => { const l = C.order(); return l.find((c) => c.id === shown) || l[0]; };
  C.open = (c) => { shown = c.id; if (C.turnTo) C.turnTo(c.id); if (PL) PL.refresh(); if (c.d) page(c.d); else { A.open(c.id); app.scrollIntoView({ block: "start", behavior: calm() }); } };
  const cook = (c) => (c.d ? A.openCook(c.id, size(c.d)) : A.openCook(c.id));

  /* ---------- a sheet of the book's own paper over the room ---------- */
  let up = null, from = null, back = "";
  const sheet = h("div.am-page", { hidden: "", role: "dialog", "aria-modal": "true", tabindex: "-1" }); document.body.append(sheet);
  function raise(hash, label, ...kids) { const was = up, keep = was === hash ? sheet.scrollTop : 0; if (!was) from = document.activeElement; up = hash; sheet.setAttribute("aria-label", label); sheet.replaceChildren(h("div.am-ptop", null, h("button.am-x", { type: "button", onclick: () => lower() }, "‹ The kitchen"), h("span", null, label)), h("div.am-pin", null, ...kids)); sheet.hidden = false; document.body.classList.add("am-reading"); sheet.scrollTop = keep; if (location.hash !== hash) history[was ? "replaceState" : "pushState"]({ am: 1 }, "", hash); if (!was) sheet.focus({ preventScroll: true }); }
  function lower(popped) { if (!up) return; up = null; sheet.hidden = true; document.body.classList.remove("am-reading"); if (!popped) { if (history.state && history.state.am) history.back(); else history.replaceState(null, "", location.pathname + location.search); } if (from && from.isConnected) from.focus({ preventScroll: true }); if (PL) PL.refresh(); }
  sheet.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); lower(); } });
  addEventListener("popstate", () => { if (up && !/^#(dish=|shopping)/.test(location.hash)) lower(true); else at(); });
  const pic = (id, w) => { const c = K.sheet(id, w, 2); c.className = "am-pic"; c.setAttribute("aria-hidden", "true"); return c; };
  const stepper = (n, set) => h("div.am-size", { role: "group", "aria-label": "How many people" }, h("button", { type: "button", "aria-label": "Fewer", disabled: n <= 1 ? "" : null, onclick: () => set(n - 1) }, "−"), h("span", null, h("b", null, String(n)), " people"), h("button", { type: "button", "aria-label": "More", disabled: n >= 48 ? "" : null, onclick: () => set(n + 1) }, "+"));

  /* ---------- a dish ---------- */
  const got = new Map();                                        // ingredients set out on the counter, for this visit
  function page(d) {
    const n = size(d), I = B.amounts(R, d, n), st = B.steps(R, d, n), k = "book-" + d.id, set = got.get(d.id) || got.set(d.id, new Set()).get(d.id), going = A.cooking(), on = going && going.id === k, L = list(), listed = L.dishes.find((x) => x.id === k), step = d.serves >= 8 ? 2 : 1;
    const size1 = (m) => { const v = Math.max(1, m > n ? n + step : n - step); S.set("sizes", { ...sizes(), [d.id]: v }); if (listed) put({ dishes: L.dishes.map((x) => (x.id === k ? { ...x, serves: v } : x)) }); page(d); };
    raise("#dish=" + d.id, d.title,
      h("header.am-phead", null, pic(d.id, 300), h("h2", null, d.title), h("p", null, d.why + "."), h("p.am-time", null, d.h >= d.t - 5 ? `${B.span(d.t)} from start to table` : d.t >= 480 ? `${d.h} minutes of work, then it waits overnight` : `${B.span(d.h)} of work, ${B.span(d.t)} in all`)),
      h("div.am-pacts", null, h("button.am-go", { type: "button", id: "am-start", onclick: () => { lower(); setTimeout(() => A.openCook(k, n), 30); } }, on ? `Back to step ${going.step + 1}` : "Start cooking"), h("button.am-alt" + (listed ? ".on" : ""), { type: "button", id: "am-buy", "aria-pressed": String(!!listed), onclick: () => { put({ dishes: listed ? L.dishes.filter((x) => x.id !== k) : L.dishes.concat({ id: k, serves: n }) }); page(d); PK.toast(listed ? "Off the shopping list." : "On the shopping list."); } }, listed ? "On your list" : "Add to shopping list")),
      h("section", null, h("div.am-ph", null, h("h3", null, "You need"), stepper(n, size1)), d.makes && n !== d.serves ? h("p.am-soft", null, `Written to make ${d.makes}. This is ${R.fmtQty(n / d.serves, "")} of that.`) : d.makes ? h("p.am-soft", null, `Makes ${d.makes}.`) : null,
        h("ul.am-need", null, ...I.map((a, i) => h("li", null, h("label", null, h("input", { type: "checkbox", checked: set.has(i) ? "" : null, onchange: (e) => { if (e.target.checked) set.add(i); else set.delete(i); } }), h("span", null, h("b", null, a.amt), a.grams ? h("small", null, ` ${a.grams} g`) : null, " " + a.said.slice(a.amt.length + 1), a.note ? h("em", null, ", " + a.note) : null)))))),
      h("section", null, h("h3", null, "What you do"), h("ol.am-do", null, ...st.map((s) => h("li", null, s.text)))),
      d.safe || d.alt || d.note ? h("section.am-know", null, h("h3", null, "Good to know"),
        d.safe ? h("div", null, h("p", null, { poultry: "Chicken is safe at 165°F in the thickest part. Colour doesn't tell you; a thermometer does.", ground: "Ground beef is safe at 160°F all the way through, whatever colour it is.", fish: "Fish is safe at 145°F, or when it flakes easily.", eggs: "Dishes made with egg are safe at 160°F, or when white and yolk are both firm.", whole: "A whole cut of beef or pork is safe at 145°F after resting three minutes. Slow dishes go well past that, for tenderness." }[d.safe]), h("p.am-guide", null, "Safe temperatures here are general guidance. The official ones: ", link(B.SEE.temps), ".")) : null,
        d.alt ? (d.bake ? h("div", null, h("p", null, d.alt), h("p.am-guide", null, "Baking up high is general guidance too. The official one: ", link(B.SEE.altitude), ".")) : h("p", null, d.alt)) : null, d.note ? h("p", null, d.note) : null) : null,
      h("div.am-pfoot", null, h("button.am-alt", { type: "button", onclick: () => { const r = R.recipe({ ...B.asRecipe(R, d, n), id: undefined }).recipe; A.keep(r); lower(); setTimeout(() => { A.open(r.id); app.scrollIntoView({ block: "start", behavior: calm() }); PK.toast("A copy is with your recipes. Change anything you like."); }, 40); } }, "Copy it to my recipes and change it")));
  }
  const link = (s) => h("a", { href: s.url, target: "_blank", rel: "noopener" }, s.title);

  /* ---------- the shopping list ---------- */
  function shopping() {
    const L = list(), ds = L.dishes.map((x) => { const r = A.byId(x.id, x.serves); return r && { ...x, r, title: r.title }; }).filter(Boolean), aisles = B.shopping(R, ds.map((x) => ({ title: x.title, lines: /^book-/.test(x.id) ? B.linesOf(R, B.byId(x.id.slice(5)), x.serves) : x.r.ingredients.map(R.parseLine) }))), t = new Set(L.ticked), all = aisles.flatMap((a) => a.items), left = all.filter((i) => !t.has(i.key)).length + L.extra.filter((e) => !t.has(e.id)).length;
    const tick = (k, v) => { const s = new Set(list().ticked); if (v) s.add(k); else s.delete(k); put({ ticked: [...s] }); shopping(); }, row = (k, name, amt, why) => h("li" + (t.has(k) ? ".got" : ""), null, h("label", null, h("input", { type: "checkbox", checked: t.has(k) ? "" : null, onchange: (e) => tick(k, e.target.checked) }), h("span", null, name, why ? h("small", null, " " + why) : null), h("b", null, amt || "")));
    const add = h("form.am-add", { onsubmit: (e) => { e.preventDefault(); const i = add.querySelector("input"), v = i.value.trim().slice(0, 120); if (!v) return; put({ extra: list().extra.concat({ id: "x" + Date.now().toString(36), t: v }) }); shopping(); sheet.querySelector(".am-add input").focus(); } }, h("input", { type: "text", maxlength: "120", placeholder: "Something else", "aria-label": "Something else to buy", enterkeyhint: "done" }), h("button.am-alt", { type: "submit" }, "Add"));
    const some = LEAD.filter((d) => !ds.some((x) => x.id === "book-" + d.id)).slice(0, 5);
    raise("#shopping", "Shopping list",
      h("header.am-shead", null, h("h2", null, all.length || L.extra.length ? (left ? `${left} thing${left === 1 ? "" : "s"} to get` : "That's everything") : "Nothing on it yet"), ds.length ? null : h("p", null, "Pick what you'll cook and the list writes itself.")),
      ds.length ? h("ul.am-for", null, ...ds.map((x) => h("li", null, h("span", null, x.title, x.serves ? h("small", null, ` for ${x.serves}`) : null), h("button", { type: "button", "aria-label": `Take ${x.title} off the list`, onclick: () => { put({ dishes: list().dishes.filter((y) => y.id !== x.id) }); shopping(); } }, "×")))) : null,
      ds.length ? null : h("div.am-some", null, ...some.map((d) => h("button.am-alt", { type: "button", onclick: () => { put({ dishes: list().dishes.concat({ id: "book-" + d.id, serves: size(d) }) }); shopping(); } }, "+ " + d.title))),
      ...aisles.map((a) => h("section", null, h("h3", null, a.name), h("ul.am-buy", null, ...a.items.map((i) => row(i.key, i.name, i.amount, i.for.length > 1 ? "for " + i.for.length + " dishes" : ""))))),
      L.extra.length ? h("section", null, h("h3", null, "Also"), h("ul.am-buy", null, ...L.extra.map((e) => row(e.id, e.t, "")))) : null, add,
      all.length || L.extra.length ? h("div.am-pfoot", null, h("button.am-alt", { type: "button", onclick: () => send(ds, aisles, L) }, navigator.share ? "Send it" : "Copy it"), h("button.am-alt", { type: "button", onclick: () => { const was = S.get("shopping", {}); S.set("shopping", {}); shopping(); PK.toast("The list is clear.", 7000, () => { S.set("shopping", was); if (up === "#shopping") shopping(); }); } }, "Start a new list")) : null);
  }
  async function send(ds, aisles, L) {
    const t = new Set(L.ticked), text = [ds.length ? "For " + ds.map((d) => d.title.toLowerCase()).join(", ") : "Shopping", ...aisles.flatMap((a) => { const l = a.items.filter((i) => !t.has(i.key)); return l.length ? ["", a.name, ...l.map((i) => `- ${i.name}${i.amount ? ` (${i.amount})` : ""}`)] : []; }), ...(L.extra.some((e) => !t.has(e.id)) ? ["", "Also", ...L.extra.filter((e) => !t.has(e.id)).map((e) => "- " + e.t)] : [])].join("\n");
    try { if (navigator.share) await navigator.share({ title: "Shopping list", text }); else { await navigator.clipboard.writeText(text); PK.toast("Copied. Paste it into a message."); } } catch (e) { if (e && e.name !== "AbortError") PK.toast("This device wouldn't share it."); }
  }

  /* ---------- the shelves ---------- */
  /* a leaf of the book's paper with the dish drawn on it */
  const leafOf = (id, on) => ({ sig: id + (on ? "*" : ""), draw(g, w, ht, I) {
    const r = I.rand(id.length * 91 + id.charCodeAt(0) * 7 + id.charCodeAt(id.length - 1)), b = g.createRadialGradient(w * 0.42, ht * 0.36, 0, w * 0.5, ht * 0.5, w * 0.8); b.addColorStop(0, on ? "#ffe9bf" : "#f4dcb4"); b.addColorStop(0.7, on ? "#f6cf8c" : "#e6c493"); b.addColorStop(1, "#c4935a"); g.fillStyle = b; g.fillRect(0, 0, w, ht);
    for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * ht, d = 20 + r() * 70, q = g.createRadialGradient(x, y, 0, x, y, d); q.addColorStop(0, r() < 0.5 ? "rgba(140,84,30,.07)" : "rgba(255,244,214,.12)"); q.addColorStop(1, "rgba(140,84,30,0)"); g.fillStyle = q; g.fillRect(x - d, y - d, d * 2, d * 2); }
    g.fillStyle = "rgba(96,60,20,.10)"; for (let i = 0; i < 260; i++) g.fillRect(r() * w, r() * ht, 1 + r() * 6, 0.7); K.draw(g, id, w / 2, ht * 0.54, w * 0.94);
  } });
  const item = (d, sub) => ({ id: d.id, title: d.title, sub: sub || `${B.span(d.t).replace(/^o/, "O")} · ${d.why}`, art: leafOf(d.id), open: () => C.open(card(d)) });
  const of = (k) => { const l = B.DISHES.filter((d) => d.on.includes(k)), i = dayNo % l.length; return [...l.slice(i), ...l.slice(0, i)]; };
  const ago = (s) => { const n = Math.round((Date.parse(PK.day() + "T12:00:00Z") - Date.parse(s + "T12:00:00Z")) / 864e5); return n <= 0 ? "Made today" : n === 1 ? "Made yesterday" : n < 14 ? `Made ${n} days ago` : `Made ${Math.round(n / 7)} weeks ago`; };
  const row = h("div.am-row", null, h("button", { type: "button", id: "am-list", onclick: shopping }, "Shopping list"), h("button", { type: "button", id: "am-what", onclick: () => { const s = document.querySelector('[data-shelf="cupboard"]'); if (s) s.closest(".place-shelf").scrollIntoView({ block: "center", behavior: calm() }); } }, "What can I make?"));
  C.place = function (scene) {
    PL = PK.place({
      scene,
      now() {
        const L = list(), n = L.dishes.length; row.firstChild.textContent = n ? `Shopping list, ${n} dish${n === 1 ? "" : "es"}` : "Shopping list";
        const k = A.cooking(), r = k && A.byId(k.id, k.serves), c = C.showing();
        if (r && (!shown || shown === k.id)) return { kicker: "On the stove", title: r.title, sub: `Step ${k.step + 1} of ${r.steps.length}. ${r.steps[k.step].length > 84 ? r.steps[k.step].slice(0, 82).replace(/\s\S*$/, "") + "…" : r.steps[k.step]}`, progress: Math.max(0.02, k.step / r.steps.length), action: `Back to step ${k.step + 1}`, go: () => A.openCook(k.id), also: { label: "Put it away", go: () => { const was = k; S.set("cooking", null); PL.refresh(); PK.toast("Put away.", 7000, () => { S.set("cooking", was); PL.refresh(); }); } } };
        const kick = c.r ? "One of yours" : shown ? "Open on the counter" : hour >= 4 && hour < 10 ? "For this morning" : hour >= 16 && hour < 20 ? (cold ? "For a cold evening" : "For tonight") : hour >= 13 && hour < 16 ? "For this afternoon" : "Open on the counter";
        return { kicker: kick, title: c.title, sub: `${c.line}. ${c.why}.`, action: `${c.verb} ${c.short}`, go: () => cook(c), also: { label: "Recipe", go: () => C.open(c) } };
      },
      shelves() {
        const own = A.recipes().slice().reverse(), made = S.list("made").slice().reverse().map((m) => ({ m, d: /^book-/.test(m.id) ? B.byId(m.id.slice(5)) : null, r: A.byId(m.id) })).filter((x) => x.r).slice(0, 10), can = B.canMake(picked), full = can.filter((x) => x.all), best = [...full, ...can.filter((x) => !x.all)].slice(0, 10);
        const S1 = { id: "cold", title: "Cold outside", note: "Soups, stews and things that bubble", items: of("cold").map((d) => item(d)) }, S2 = { id: "quick", title: "On the table in half an hour", items: of("quick").map((d) => item(d)) };
        return [...(cold ? [S2, S1] : [S2]),
          { id: "cupboard", title: "What's in the cupboard?", note: picked.length ? "Tap again to take one away" : "Pick two or three things", items: B.CUPBOARD.map(([id, name]) => ({ id, title: name, art: leafOf("c_" + id, picked.includes(id)), on: picked.includes(id), open: () => { picked = picked.includes(id) ? picked.filter((x) => x !== id) : picked.concat(id).slice(-4); PL.refresh(); } })) },
          picked.length ? { id: "can", title: "Then you could make", note: picked.length < 2 ? "" : full.length ? (full.length < best.length ? `The first ${full.length === 1 ? "one uses" : full.length + " use"} everything you picked` : "") : "Nothing uses all of them, but these come close", items: best.map((x) => item(x.d, x.more.length ? `You'd also need ${x.more.slice(0, 3).map((k) => B.ING[k][2] || B.ING[k][0].replace(/^(boneless|grated|crumbled|fresh|very ripe) /, "")).join(", ")}${x.more.length > 3 ? ` and ${x.more.length - 3} more` : ""}` : "You have it all")) } : null,
          { id: "kids", title: "For the kids to make", note: "With a grown-up at the stove", items: of("kids").map((d) => item(d)) },
          { id: "bake", title: "Weekend baking", note: "Mixed for 4,600 feet", items: of("bake").map((d) => item(d)) },
          { id: "breakfast", title: "Worth getting up for", items: of("breakfast").map((d) => item(d)) },
          made.length ? { id: "made", title: "Make it again", items: made.map(({ m, d, r }) => (d ? item(d, ago(m.on)) : { id: m.id, title: r.title, sub: ago(m.on), art: leafOf(K.like(r.title)), open: () => C.open(ownCard(r)) })) } : null,
          { id: "show", title: "When people are coming", items: of("show").map((d) => item(d)) },
          { id: "snack", title: "A little something", items: of("snack").map((d) => item(d)) },
          cold ? null : S1,
          { id: "own", title: "Your recipes", items: [...own.map((r) => ({ id: r.id, title: r.title, sub: ownCard(r).line, art: leafOf(K.like(r.title)), open: () => C.open(ownCard(r)) })), { id: "write", title: "Write one down", sub: "The way your family makes it", art: leafOf("own"), open: () => A.write() }] }];
      },
      desk: { title: "Your recipes", note: "In your words. Make a bigger or smaller copy, and the original stays as it was" }
    });
    document.querySelector("[data-place-now]").after(row); at(); return PL;
  };
  function at() { const m = /^#dish=([a-z]+)$/.exec(location.hash), d = m && B.byId(m[1]); if (d) { if (C.turnTo) C.turnTo("book-" + d.id); shown = "book-" + d.id; page(d); } else if (location.hash === "#shopping") shopping(); }
  Object.assign(A, { book: C, page: (id) => page(B.byId(id)), shopping });
})();
