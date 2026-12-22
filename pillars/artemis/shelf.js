/* Artemis's shelves (22 Dec 2026): who lives around here, what to look for today, and his own animals. An animal opens as a page of a field
   book: its drawing, how to know it, where and when to look, what to do if you meet it, and one tap to keep the day you saw it. "What was
   that?" works from size, colour, place and hour. Records: prometheus.artemis.sightings and .lists (ticks on the ready lists), both as private
   as the rest: on this device, never published. */
(function () {
  "use strict";
  const T = window.ARTEMIS, W = window.ARTEMIS_WILD, C = window.ARTEMIS_COMPANIONS, INK = window.ARTEMIS_INK, h = PK.h; if (!T || !W || !INK || !PK.place) return;
  const S = T.S, app = document.getElementById("app"), d0 = new Date(), hour = d0.getHours(), month = d0.getMonth() + 1, dayNo = Math.floor((Date.now() - d0.getTimezoneOffset() * 6e4) / 864e5), today = () => PK.day(), calm = () => (PK.reduced && PK.reduced() ? "auto" : "smooth"), R = {}; let PL = null, playedNow = false;
  const seen = () => S.list("sightings"), seenOf = (id) => seen().filter((s) => s.animal === id).sort((a, b) => b.day.localeCompare(a.day) || String(b.at).localeCompare(String(a.at))), day1 = (s) => new Date(s + "T12:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric" }), days = (s) => Math.round((Date.parse(today() + "T12:00:00Z") - Date.parse(s + "T12:00:00Z")) / 864e5), ago = (s) => { const n = days(s); return n <= 0 ? "today" : n === 1 ? "yesterday" : n < 14 ? `${n} days ago` : day1(s); };
  const the = (a) => (/^(Mexican|Merriam|Blainville|Steller|Clark|Anna|California|Pacific)/.test(a.name) ? a.name : a.name[0].toLowerCase() + a.name.slice(1)), an = (a) => (/^[AEIOU]/i.test(a.name) ? "an " : "a ") + the(a);

  /* ---------- a page of the field book over the room ---------- */
  let up = null, from = null; const sheet = h("div.at-page", { hidden: "", role: "dialog", "aria-modal": "true", tabindex: "-1" }); document.body.append(sheet);
  function raise(hash, label, ...kids) { const was = up, keep = was === hash ? sheet.scrollTop : 0; if (!was) from = document.activeElement; up = hash; sheet.setAttribute("aria-label", label); sheet.replaceChildren(h("div.at-ptop", null, h("button.at-x", { type: "button", onclick: () => lower() }, "‹ Animals"), h("span", null, label)), h("div.at-pin", null, ...kids)); sheet.hidden = false; document.body.classList.add("at-reading"); sheet.scrollTop = keep; if (location.hash !== hash) history[was ? "replaceState" : "pushState"]({ at: 1 }, "", hash); if (!was) sheet.focus({ preventScroll: true }); }
  function lower(popped) { if (!up) return; up = null; sheet.hidden = true; document.body.classList.remove("at-reading"); if (!popped) { if (history.state && history.state.at) history.back(); else history.replaceState(null, "", location.pathname + location.search); } if (from && from.isConnected) from.focus({ preventScroll: true }); if (PL) PL.refresh(); }
  sheet.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); lower(); } }); const MINE = /^#(wild=|find|seen|list=)/;
  addEventListener("popstate", () => { if (up && !MINE.test(location.hash)) lower(true); else at(); });
  const link = (s) => h("a", { href: s.url, target: "_blank", rel: "noopener" }, s.title), pic = (id, w) => { const c = INK.sheet(id, w * 2); c.className = "at-pic"; c.setAttribute("aria-hidden", "true"); return c; };

  /* ---------- an animal ---------- */
  const NEW = { id: null };                                      // the sighting just made, so its place and note can be filled in where it stands
  function saw(a, quietly) { const r = W.sighting({ animal: a.id, day: today() }); S.set("sightings", seen().concat(r.sighting)); NEW.id = r.sighting.id; if (up) wild(a.id); PK.toast(`${a.name}, ${day1(today())}. Kept.`, 7000, () => { S.set("sightings", seen().filter((s) => s.id !== r.sighting.id)); NEW.id = null; if (up) wild(a.id); else PL.refresh(); }); if (!quietly && up) { const i = sheet.querySelector("#at-where"); if (i) i.scrollIntoView({ block: "center", behavior: calm() }); } PL.refresh(); }
  const hours = { d: "In daylight", n: "After dark", t: "Early and late in the day" };
  function wild(id) {
    const a = W.byId(id); if (!a) return; const l = seenOf(id), nw = l.find((s) => s.id === NEW.id), M = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"], set = (k) => (e) => S.update("sightings", nw.id, { [k]: e.target.value.trim().slice(0, k === "note" ? 600 : 80) });
    raise("#wild=" + id, a.name, h("header.at-phead", null, pic(id, 330), h("h2", null, a.name), h("p", null, a.line + ".")),
      h("div.at-pacts", null, h("button.at-go", { type: "button", id: "at-saw", onclick: () => saw(a) }, l.length ? "I saw another" : "I saw one"), h("button.at-alt", { type: "button", onclick: find }, "Not this one?")),
      nw ? h("div.at-new", null, h("b", null, "Kept for today."), h("label", null, "Where?", h("input", { id: "at-where", value: nw.where, maxlength: "80", placeholder: "By the creek, on the shed", onchange: set("where") })), h("label", null, "Anything to remember?", h("input", { value: nw.note, maxlength: "600", placeholder: "Two of them, heading uphill", onchange: set("note") }))) : null,
      h("section", null, h("h3", null, "How to know it"), h("p.at-say", null, a.know)),
      h("section", null, h("h3", null, "Where and when to look"), h("p.at-say", null, a.look), h("p.at-soft", null, `${hours[a.when]}. ${a.months.length === 12 ? "All year." : W.about(a, month) ? "About now." : "Not much about this month."}`), h("div.at-months12", { role: "img", "aria-label": a.months.length === 12 ? "About all year" : "About in " + a.months.map((m) => day1(`2026-${String(m).padStart(2, "0")}-15`).split(" ")[0]).join(", ") }, ...M.map((m, i) => h("i" + (a.months.includes(i + 1) ? ".on" : "") + (i + 1 === month ? ".now" : ""), null, m)))),
      a.meet ? h("section.at-meet", null, h("h3", null, "If you meet it"), h("p.at-say", null, a.meet)) : null, h("section", null, h("h3", null, "One more thing"), h("p.at-say", null, a.odd)),
      l.length ? h("section", null, h("h3", null, `You've seen ${l.length === 1 ? "one" : "it " + l.length + " times"}`), log(l, () => wild(id))) : null,
      h("p.at-guide", null, "These notes are general guidance, not checked against the official page. Here it is: ", link(a.see), "."));
  }
  const log = (l, again) => h("ul.at-log", null, ...l.map((s) => { const a = W.byId(s.animal); return h("li", null, h("button.at-row", { type: "button", onclick: () => wild(s.animal) }, pic(s.animal, 60), h("span", null, h("b", null, a ? a.name : s.animal), h("small", null, [day1(s.day), s.where].filter(Boolean).join(", ")), s.note ? h("small", null, s.note) : null)), h("button.at-del", { type: "button", "aria-label": `Remove ${a ? a.name : "it"}, ${day1(s.day)}`, onclick: () => { const was = seen(); S.set("sightings", was.filter((x) => x.id !== s.id)); again(); PK.toast("Removed.", 7000, () => { S.set("sightings", was); if (up) again(); PL.refresh(); }); } }, "×")); }));

  /* ---------- what was that? ---------- */
  const Q = { size: null, col: null, where: null, when: null };
  function find() {
    const group = (k, title, opts) => h("section.at-q", null, h("h3", null, title), h("div.at-chips", { role: "group", "aria-label": title }, ...opts.map(([v, t]) => h("button" + (Q[k] === v ? ".on" : ""), { type: "button", "aria-pressed": String(Q[k] === v), "data-q": k + ":" + v, onclick: () => { Q[k] = Q[k] === v ? null : v; find(); } }, k === "col" ? h("i", { style: `background:${{ black: "#26211f", white: "#fbf6e8", gray: "#8d9094", brown: "#7a5637", tan: "#c9a877", blue: "#2f63ba", green: "#5f8f4a", red: "#c43a30", orange: "#d9752e", yellow: "#e6c04a", spotted: "radial-gradient(circle at 30% 30%, #4a3524 22%, #d8bd8e 24%)", striped: "repeating-linear-gradient(90deg, #4a3524 0 3px, #e6d5b2 3px 6px)" }[v]}` }) : null, t)))), res = W.find({ ...Q, month }), n = ["size", "col", "where", "when"].filter((k) => Q[k]).length;
    raise("#find", "What was that?", h("header.at-shead", null, h("h2", null, "What was that?"), h("p", null, "Tap what you're sure of. One or two is enough.")),
      group("size", "How big?", Object.entries(W.SIZE)), group("col", "What color, mostly?", W.COLS.map((c) => [c, c[0].toUpperCase() + c.slice(1)])), group("where", "Where was it?", Object.entries(W.WHERE)), group("when", "What time?", Object.entries(W.WHEN)),
      n ? h("section", null, h("h3", null, res.length ? (res[0].hit === n && (!res[1] || res[1].s < res[0].s - 1.2) ? "Most likely" : "It could be") : "Nothing here fits"), res.length ? h("ul.at-log", null, ...res.map(({ a }) => h("li", null, h("button.at-row", { type: "button", "data-found": a.id, onclick: () => wild(a.id) }, pic(a.id, 84), h("span", null, h("b", null, a.name), h("small", null, a.line)))))) : h("p.at-soft", null, "Take one answer away and try again.")) : null, n ? h("div.at-pacts", null, h("button.at-alt", { type: "button", onclick: () => { for (const k in Q) Q[k] = null; find(); sheet.scrollTop = 0; } }, "Start again")) : null);
  }
  function seenPage() { const l = seen().slice().sort((a, b) => b.day.localeCompare(a.day) || String(b.at).localeCompare(String(a.at))), kinds = new Set(l.map((s) => s.animal)).size; raise("#seen", "What you've seen", h("header.at-shead", null, h("h2", null, l.length ? `${kinds} of ${W.ANIMALS.length}` : "Your list starts with one"), h("p", null, l.length ? `kinds of animal, and ${l.length} sighting${l.length === 1 ? "" : "s"} in all.` : "A raven on a wire counts. Open any animal and tap “I saw one”.")), l.length ? log(l, seenPage) : h("div.at-pacts", null, h("button.at-go", { type: "button", onclick: () => wild("raven") }, "Start with a raven")), h("p.at-guide", null, "California keeps a record of unusual ones too: ", link(W.SEE.sightings), ".")); }

  /* ---------- lists to have ready ---------- */
  const lists = () => S.get("lists", {}) || {};
  function listPage(id) { const L = W.LISTS.find((x) => x.id === id); if (!L) return; const t = new Set(lists()[id] || []); raise("#list=" + id, L.title, h("header.at-phead", null, pic("l_" + id, 220), h("h2", null, L.title), h("p", null, L.line + ".")), h("ul.at-ticks", null, ...L.items.map((x, i) => h("li", null, h("label", null, h("input", { type: "checkbox", checked: t.has(i) ? "" : null, onchange: (e) => { if (e.target.checked) t.add(i); else t.delete(i); S.set("lists", { ...lists(), [id]: [...t].sort((a, b) => a - b) }); } }), h("span", null, x))))), h("div.at-pacts", null, h("button.at-alt", { type: "button", onclick: () => { const n = { ...lists() }; delete n[id]; S.set("lists", n); listPage(id); } }, "Clear the ticks")), h("p.at-guide", null, L.see ? "This is general guidance, not advice for your animal. The official page: " : "This is general guidance, not advice for your animal. Your vet knows it best.", L.see ? link(W.PETS[L.see]) : null, L.see ? "." : null)); }

  /* ---------- the shelves ---------- */
  const plate = (id, kind) => ({ sig: id, draw: (g, w, ht) => INK.plate(g, w, ht, id, kind) }), kindOf = (a) => (a.when === "n" ? "night" : a.kind), card = (a, sub) => ({ id: a.id, title: a.name, sub: sub || a.line, art: plate(a.id, kindOf(a)), tag: seenOf(a.id).length ? "Seen" : undefined, open: () => wild(a.id) });
  const PET = { dog: null, cat: "pet_cat", horse: "pet_horse", rabbit: "cottontail", bird: "bluebird", fish: "pet_fish", reptile: "fencelizard", other: "pet_other" }, head = new Image(), ear = new Image(); head.src = "dog-head.webp"; ear.src = "dog-ear.webp";
  /* a dog's card is the painted dog's own head, on the same paper */
  const petArt = (c) => (c.kind === "dog" ? { sig: "dog", draw(g, w, ht) { INK.plate(g, w, ht, "none", "big"); const k = w / 172, put = () => { g.save(); g.translate(w * 0.5 - 547 * k, ht * 0.54 - 1112 * k); g.scale(k, k); g.drawImage(head, 470, 1056, 154, 120); g.drawImage(ear, 476, 1072, 76, 100); g.restore(); }; Promise.all([head, ear].map((i) => (i.decode ? i.decode() : 0))).then(put).catch(() => {}); } } : plate(PET[c.kind] || "pet_other", "big"));
  const turn = (l) => { if (!l.length) return l; const i = dayNo % l.length; return [...l.slice(i), ...l.slice(0, i)]; };
  const care = () => { const t = today(), late = [], soon = []; for (const c of T.companions()) { const L = C.timeline(c, T.cares(), t); for (const d of L.overdue) late.push({ c, d }); for (const d of L.due) if ((Date.parse(d.due) - Date.parse(t)) / 864e5 <= 10) soon.push({ c, d }); } return { late, soon }; };
  const row = h("div.at-rowbtns", null, h("button", { type: "button", id: "at-find", onclick: find }, "What was that?"), h("button", { type: "button", id: "at-seen", onclick: seenPage }, "What you've seen"));
  R.played = () => { playedNow = true; if (PL) PL.refresh(); };
  R.place = function (scene) {
    PL = PK.place({
      scene,
      now() {
        const { late, soon } = care(), cur = T.current() || T.companions()[0], play = playedNow && cur ? { label: `Play, for ${cur.name}`, go: () => { playedNow = false; T.quick(cur.id, "play"); PL.refresh(); } } : null, x = late[0] || soon[0];
        if (x) return { kicker: late[0] ? "Overdue" : "Coming up", title: `${x.c.name}: ${C.CARE[x.d.type].toLowerCase()}`, sub: `${late[0] ? "It was due" : "Due"} ${day1(x.d.due)}.`, action: "It's done", go: () => T.record(x.c.id, x.d.type), also: play || { label: x.c.name, go: () => T.show(x.c.id) } };
        const a = W.today(dayNo, month, hour), dark = hour >= 19 || hour < 5;
        return { kicker: dark && a.when === "n" ? "Out there tonight" : dark ? "Look for it tomorrow" : "Look for this one today", title: a.name, sub: `${a.line}. ${hours[a.when]}.`, action: "Show me", go: () => wild(a.id), also: play || { label: "I saw one", go: () => saw(a, true) } };
      },
      shelves() {
        const l = W.ANIMALS, near = l.filter((a) => W.now(a, month, hour)), home = (a) => !["elk", "pronghorn"].includes(a.id), here = [...turn(near.filter(home)), ...(near.length > 7 ? [] : turn(l.filter((a) => W.about(a, month) && !near.includes(a) && home(a))))], last = [], got = new Set(); for (const s of seen().slice().sort((a, b) => b.day.localeCompare(a.day) || String(b.at).localeCompare(String(a.at)))) if (!got.has(s.animal) && W.byId(s.animal)) { got.add(s.animal); last.push(s); }
        const of = (k) => { const x = l.filter((a) => a.kind === k); return [...x.filter((a) => W.about(a, month)), ...x.filter((a) => !W.about(a, month))]; }, L = [...W.LISTS].sort((a, b) => Number(!!b.months && b.months.includes(month)) - Number(!!a.months && a.months.includes(month)) || Number(!!a.months) - Number(!!b.months));
        return [
          { id: "now", title: "About now", note: near.length > 7 ? "This month, at this hour" : "This hour first, then the rest of the month", items: here.slice(0, 12).map((a) => card(a)) },
          last.length ? { id: "seen", title: "Seen lately", items: last.slice(0, 12).map((s) => { const a = W.byId(s.animal); return { ...card(a, [ago(s.day), s.where].filter(Boolean).join(", ").replace(/^./, (c) => c.toUpperCase())), id: a.id + "-seen", tag: undefined }; }) } : null,
          { id: "birds", title: "Birds", items: of("bird").map((a) => card(a)) },
          { id: "big", title: "Big ones", note: "And what to do if you meet one", items: of("big").map((a) => card(a)) },
          { id: "pets", title: "Your animals", items: [...T.companions().map((c) => { const Tl = C.timeline(c, T.cares(), today()), n = Tl.overdue[0] || Tl.due[0]; return { id: c.id, title: c.name, sub: n ? `${C.CARE[n.type]} ${Tl.overdue[0] ? "was due" : "due"} ${day1(n.due)}` : Tl.events[0] ? `${C.CARE[Tl.events[0].type]} ${ago(Tl.events[0].date)}` : ([Tl.age, c.breed].filter(Boolean).join(", ") || C.KINDS[c.kind]).replace(/^./, (x) => x.toUpperCase()), tag: Tl.overdue[0] ? "Due" : undefined, art: petArt(c), open: () => T.show(c.id) }; }), { id: "add", title: T.companions().length ? "Add another" : "Add your dog or cat", sub: "Shots, weight, vet, what's due", art: plate("pet_other", "big"), open: () => T.add() }] },
          { id: "night", title: "At night", note: "Listen first", items: l.filter((a) => a.when === "n").map((a) => ({ ...card(a), id: a.id + "-n" })) },
          { id: "small", title: "Small and quick", items: of("small").map((a) => card(a)) },
          { id: "scale", title: "Scales, toe pads and eight legs", items: of("scale").map((a) => card(a)) },
          { id: "lists", title: "Good to have ready", note: "For your own animals", items: L.map((x) => ({ id: x.id, title: x.title, sub: x.line, art: plate("l_" + x.id, "big"), open: () => listPage(x.id) })) }
        ];
      },
      desk: { title: "Your animals' records", note: "Private: only on this device" }
    });
    document.querySelector("[data-place-now]").after(row); at(); return PL;
  };
  function at() { const k = location.hash, a = /^#wild=([a-z]+)$/.exec(k), l = /^#list=([a-z]+)$/.exec(k); if (a && W.byId(a[1])) wild(a[1]); else if (k === "#find") find(); else if (k === "#seen") seenPage(); else if (l) listPage(l[1]); }
  Object.assign(R, { wild, find, seen: seenPage, list: listPage }); window.ARTEMIS_ROOM = R;
})();
