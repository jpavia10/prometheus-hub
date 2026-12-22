/* Reading a page of the story, full screen (21 Dec 2026): a trip with his own photos, a family story, a person, or a day in history. The
   records are fetched from where they live (Odyssey, Kin, the Athenaeum) when one is opened, shown, and never kept here; every page ends
   with the way to the record itself. window.CHRONICLE.read({ kind: "trip"|"story"|"person"|"event", id, at? }). */
(function () {
  "use strict";
  const K = window.CHRONICLE, L = window.CHRONICLE_LINKS; if (!K || !L) return;
  const { h, toast } = PK, KIN = "../kin/lineage/", OD = "../odyssey/", STILL = matchMedia("(prefers-reduced-motion: reduce)").matches || /[?&]still=1\b/.test(location.search);
  const got = {}; let line = Promise.resolve();
  const need = (src) => got[src] || (got[src] = new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => { delete got[src]; s.remove(); no(Error("missing")); }; document.head.append(s); }));
  const inTurn = (f) => (line = line.catch(() => {}).then(f));
  let told = null; const EMPTY = () => Object.fromEntries("people families places sources events conflicts hypotheses questions log media certainty askTable known stories".split(" ").map((k) => [k, []]));
  /* the stories' file can be read without the family records it hangs on, a tenth of their size */
  const stories = () => inTurn(async () => { if (told) return told; const had = window.KIN_LINEAGE, bare = had || EMPTY(); window.KIN_LINEAGE = bare; await need(KIN + "stories.js"); told = bare.stories; if (!had && window.KIN_LINEAGE === bare) delete window.KIN_LINEAGE; return told; });
  const people = () => inTurn(async () => { await need(KIN + "data.js"); await need(KIN + "album.js"); return window.KIN_LINEAGE; });
  const photos = () => need(OD + "photos.js").then(() => window.ODYSSEY_PHOTOS), history_ = () => need("../athenaeum/data/world-history.js").then(() => window.PK_HISTORY.entries);
  const clean = (s) => String(s || "").replace(/\s+[—–]\s+/g, ", ").replace(/—/g, ", "), day = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const span = (a, b) => { const A = new Date(a + "T12:00:00"), B = new Date(b + "T12:00:00"), m = (d) => d.toLocaleDateString("en-US", { month: "long" }), y = A.getFullYear(); return a === b ? day(a) : A.getMonth() === B.getMonth() && y === B.getFullYear() ? `${m(A)} ${A.getDate()} to ${B.getDate()}, ${y}` : `${m(A)} ${A.getDate()} to ${m(B)} ${B.getDate()}, ${B.getFullYear()}`; };
  K.span = span;

  let box = null, art = null, bar = null, opener = null, pushed = false, now = null, turn = 0;
  function build() {
    if (box) return; art = h("article.ch-leaf"); bar = h("button.ch-tb", { type: "button", onclick: () => { const w = now && now.w; close(); if (w) setTimeout(() => K.write(w), 60); } }, "Write about it");
    box = h("div.ch-book", { role: "dialog", "aria-modal": "true", "aria-label": "Reading", hidden: "" }, h("div.ch-top", null, h("button.ch-tb", { type: "button", onclick: () => close() }, "‹ Back"), bar), h("div.ch-scroll", { tabindex: "-1" }, art)); document.body.append(box);
    addEventListener("popstate", () => { if (!box.hidden) { pushed = false; close(true); } });
    document.addEventListener("keydown", (e) => { if (box.hidden) return; if (e.key === "Escape") { e.preventDefault(); close(); } else if (e.key === "Tab") { const f = [...box.querySelectorAll("button, a[href]")].filter((b) => b.offsetParent !== null), i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } } });
  }
  const out = (href, t) => h("a.ch-out", { href }, t), next = (t, e) => h("button.ch-next", { type: "button", onclick: () => K.read(e) }, h("span", null, "Next"), h("b", null, t));
  const fig = (src, cap, o = {}) => h("figure", o.w ? { style: `--r:${o.w}/${o.h}` } : null, h("img", { src, alt: cap || "", loading: o.first ? "eager" : "lazy", decoding: "async" }), cap || o.when ? h("figcaption", null, cap || "", o.when ? h("i", null, o.when) : null) : null);
  const paras = (t) => clean(t).split(/\n{2,}/).map((p) => h("p", null, p)), wait = () => h("p.ch-wait", { role: "status" }, "Opening…"), sorry = (w) => { w.textContent = navigator.onLine ? "This page didn't arrive. Go back and try again." : "You're offline, and this page hasn't been opened here yet."; };

  const SHOW = {
    trip(e) {
      const i = L.trips.findIndex((t) => t.id === e.id), t = L.trips[i], w = wait(), m = t.start.slice(0, 7) === t.end.slice(0, 7) ? t.start.slice(0, 7) : t.start.slice(0, 4), ref = "odyssey/trip/" + t.id, nx = L.trips[(i + 1) % L.trips.length];
      now.w = { title: t.name, when: m, place: t.dest.slice(0, 140), sources: K.has(ref) ? [ref] : [], nudge: "What the photos don't show." }; bar.textContent = "Write about it";
      const reel = h("div.ch-reel", { tabindex: "0", role: "group", "aria-label": "Your photos. Swipe for the next one." }, fig(`${OD}photos/t/${t.pic}.webp`, t.cap, { first: true })), wrote = K.memories().filter((q) => !q.draft && q.range && q.range.from <= t.end && q.range.to >= t.start && q.range.precision !== "decade");
      photos().then((all) => { if (now.e !== e) return; const l = all[t.id] || [], k = Math.max(0, l.findIndex((p) => p.id === (e.pic || t.pic))); reel.replaceChildren(...l.map((p, j) => fig(`${OD}photos/${p.id}.webp`, clean(p.cap), { w: p.w, h: p.h, when: day(p.at), first: Math.abs(j - k) < 2 }))); reel.scrollLeft = k * reel.clientWidth; w.remove(); }).catch(() => sorry(w));
      return [reel, h("p.ch-when2", null, span(t.start, t.end)), h("h1", { tabindex: "-1" }, t.name), h("p", null, `${t.dest}.`), w, ...(wrote.length ? [h("h2", null, "What you wrote"), ...wrote.map((q) => h("button.ch-mine", { type: "button", onclick: () => { close(); setTimeout(() => K.openMemory(q.id), 60); } }, q.title))] : []), h("div.ch-ends", null, out(OD, "The whole trip, in Odyssey")), next(nx.name, { kind: "trip", id: nx.id })];
    },
    story(e) {
      const i = L.stories.findIndex((s) => s.id === e.id), s = L.stories[i], w = wait(), nx = L.stories[(i + 1) % L.stories.length], body = h("div"); now.w = { title: "What I was told: " + s.title.split(":")[0], nudge: "Who told you, and what did they say?" }; bar.textContent = "Add what you know";
      stories().then((all) => { if (now.e !== e) return; const q = all.find((x) => x.id === s.id); w.remove(); body.replaceChildren(...q.chapters.map((c, j) => { const [, , , img, cap] = s.ch[j] || []; return h("section", { "data-ch": String(j) }, h("p.ch-when2", null, clean(c.when)), h("h2", null, clean(c.title)), img ? fig(`${KIN}docs/${img}.webp`, cap) : null, ...paras(c.text)); })); if (e.at) { const g = body.querySelector(`[data-ch="${e.at}"]`); if (g) requestAnimationFrame(() => { box.querySelector(".ch-scroll").scrollTop = g.offsetTop - 70; }); } }).catch(() => sorry(w));
      return [h("p.ch-when2", null, s.span), h("h1", { tabindex: "-1" }, s.title), h("p.ch-lead", null, s.lead), w, body, h("div.ch-ends", null, out(`../kin/?story=${s.id}`, "The records behind it, in Kin")), next(nx.title, { kind: "story", id: nx.id })];
    },
    person(e) {
      const i = L.faces.findIndex((f) => f.id === e.id), f = L.faces[i], w = wait(), more = h("div"), nx = L.faces[(i + 1) % L.faces.length]; now.w = { title: "What I know about " + f.name.replace(/ \w+ /, " "), people: f.name, nudge: "A saying, a habit, a story you were told." }; bar.textContent = "Add what you know";
      people().then((D) => { if (now.e !== e) return; w.remove(); const ev = D.events.filter((x) => (x.who || []).includes(f.id) && x.date && x.conclusion && x.confidence !== "possible").sort((a, b) => String(a.date.sort).localeCompare(String(b.date.sort))), pics = D.media.filter((m) => m.img && !/^ctx-/.test(m.img) && (m.people || [m.person]).includes(f.id)).slice(0, 14), sum = (D.people.find((p) => p.id === f.id) || {}).summary; if (sum) line_.textContent = clean(sum);
        more.replaceChildren(...(ev.length ? [h("h2", null, "What the records say"), h("ol.ch-dates", null, ...ev.map((x) => h("li", null, h("b", null, clean(x.date.text)), h("span", null, clean(x.conclusion)))))] : []), ...(pics.length ? [h("h2", null, "In the album"), h("div.ch-pics", null, ...pics.map((m) => fig(`${KIN}docs/${m.img}.webp`, clean(m.caption || m.title))))] : [])); }).catch(() => sorry(w));
      const line_ = h("p.ch-lead", null, f.line); return [h("img.ch-face", { src: `${KIN}docs/${f.face}.webp`, alt: "" }), h("h1", { tabindex: "-1" }, f.name), line_, w, more, h("div.ch-ends", null, out(`../kin/tree/#${f.id}`, "Find them in the tree"), out(`../kin/album/#${f.id}`, "Their pictures")), next(nx.name, { kind: "person", id: nx.id })];
    },
    event(e) {
      const w = wait(), body = h("div"); now.w = { title: "Where I was: " + e.title, nudge: "If you were there, or were told about it." }; bar.textContent = "Write about it"; bar.hidden = +e.year < 1950;
      history_().then((all) => { if (now.e !== e) return; const q = all.find((x) => x.id === e.id); w.remove(); body.replaceChildren(...paras(q.text), ...(q.place && q.place.place ? [h("p.ch-when2", null, clean(q.place.place))] : []), ...((q.sources || []).filter((x) => /^https:/.test(x.url || "")).length ? [h("h2", null, "Where this comes from"), h("ul.ch-src2", null, ...q.sources.filter((x) => /^https:/.test(x.url || "")).map((x) => h("li", null, h("a", { href: x.url, target: "_blank", rel: "noopener" }, clean(x.cite || x.url)))))] : [])); }).catch(() => sorry(w));
      return [h("p.ch-year", null, String(e.year)), h("p.ch-when2", null, e.when), h("h1", { tabindex: "-1" }, e.title), w, body, h("div.ch-ends", null, out(`../athenaeum/#event/${e.id}`, "Its place in history, in the Athenaeum"))];
    }
  };
  K.read = function (e, by) {
    build(); const was = !box.hidden; now = { e }; bar.hidden = false; art.className = "ch-leaf " + e.kind; art.replaceChildren(...SHOW[e.kind](e)); const sc = box.querySelector(".ch-scroll"); sc.scrollTop = 0;
    if (!was) { opener = by && by.nodeType ? by : document.activeElement; box.hidden = false; box.style.pointerEvents = "none"; setTimeout(() => { box.style.pointerEvents = ""; }, 360); document.body.classList.add("ch-open"); const sh = document.querySelector(".shell"); if (sh) sh.inert = true; try { history.pushState({ ch: 1 }, ""); pushed = true; } catch (_) { pushed = false; } }
    if (!STILL && art.animate) art.animate([{ opacity: 0, transform: was ? "translateX(40px)" : "translateY(26px)" }, { opacity: 1, transform: "none" }], { duration: 380, easing: "cubic-bezier(.2,.8,.3,1)" }); const t = art.querySelector("h1"); if (t) t.focus({ preventScroll: true });
  };
  function close(popped) { if (!box || box.hidden) return; box.hidden = true; now = null; art.replaceChildren(); document.body.classList.remove("ch-open"); const sh = document.querySelector(".shell"); if (sh) sh.inert = false; if (!popped && pushed) { pushed = false; history.back(); } if (opener && opener.isConnected) opener.focus({ preventScroll: true }); opener = null; }
  K.closeRead = close; K.readingNow = () => (box && !box.hidden && now ? { kind: now.e.kind, id: now.e.id } : null);
})();
