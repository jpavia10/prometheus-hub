/* Kin's pages (22 Dec 2026): what opens over the room. A person (#P-ada), a story (#story-termenas), the month (#month), one picture or
   one paper full size. Every word comes through family.js; the pictures are the originals, never recoloured or cut. The phone's Back
   closes what is open, one step at a time. window.KINPAGES */
(function () {
  "use strict";
  const F = window.KINFAM; if (!F || !window.PK) return; const { h } = PK, D = document, BASE = window.KIN_BASE || "", DOCS = BASE + "lineage/docs/", PRE = window.KIN_ROUTE || "", $ = (s, r) => (r || D).querySelector(s);
  const btn = (cls, label, fn, ...kids) => h("button." + cls, { type: "button", onclick: fn, ...(label ? { "aria-label": label } : {}) }, ...kids);
  const img = (src, o = {}) => h("img", { src, alt: o.alt || "", loading: o.eager ? "eager" : "lazy", decoding: "async", ...(o.w ? { width: o.w, height: o.h } : {}) });

  /* the tree and the album open the same pages: KIN_BASE is the way back to pillars/kin/, KIN_ROUTE keeps their own #P- addresses apart */
  /* ---------- an initial, where there is no face: an enamel locket, green for your father's side, plum for your mother's ---------- */
  function medallion(g, w, H, id) {
    const I = PK.ink, x = w / 2, y = H / 2, r = Math.min(w, H) * 0.36, rel = F.rel(id), mum = /\byour mother's|^Your mother/i.test(rel) || (/sisters? /.test(rel) && /Jessica|Samantha/.test(rel)), you = id === F.root, A = you ? [122, 84, 30] : mum ? [92, 46, 70] : [36, 78, 74], bg = g.createLinearGradient(0, 0, w, H); bg.addColorStop(0, I.rgba(I.mix(A, "#0b141b", 0.62))); bg.addColorStop(1, "#0a131a"); g.fillStyle = bg; g.fillRect(0, 0, w, H);
    I.halo(g, x, y - r * 0.2, r * 1.9, [244, 212, 148], 0.12); const e = g.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r * 1.05); e.addColorStop(0, I.rgba(I.mix(A, "#ffffff", 0.26))); e.addColorStop(0.6, I.rgba(A)); e.addColorStop(1, I.rgba(I.mix(A, "#000000", 0.45))); g.fillStyle = e; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    for (const [k, lw, c] of [[1.06, r * 0.07, "#d9ac5e"], [1.02, r * 0.018, "#fbe7b8"], [1.105, r * 0.014, "#7c5a24"], [0.86, r * 0.014, "rgba(244,212,148,.55)"]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.arc(x, y, r * k, 0, 7); g.stroke(); }
    g.fillStyle = "rgba(244,212,148,.8)"; for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const a = Math.PI / 2 + s * (0.3 + i * 0.17); g.save(); g.translate(x + Math.cos(a) * r * 0.73, y + Math.sin(a) * r * 0.73); g.rotate(a + s * 0.9); g.beginPath(); g.ellipse(0, 0, r * 0.075, r * 0.027, 0, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = "#fbeecb"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `500 ${Math.round(r * 0.98)}px Georgia, "Noto Serif", serif`; g.fillText(F.known(id) ? F.first(id)[0].toUpperCase() : "?", x, y - r * 0.02); const s = g.createLinearGradient(x, y - r, x, y); s.addColorStop(0, "rgba(255,255,255,.22)"); s.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = s; g.beginPath(); g.ellipse(x, y - r * 0.46, r * 0.66, r * 0.4, 0, 0, 7); g.fill();
  }
  const brief = (cap) => { const t = F.plain(cap).replace(/ \([^)]*\)/g, "").split(/[:;](?= )|(?<!\b(?:Co|Mr|Mrs|St|Dr|No|[A-Z]))\.(?=[\s"]|$)/)[0].replace(/^"([^"]+)"$/, "$1"); return t.length > 74 ? t.slice(0, 72).replace(/[\s,]+\S*$/, "") + "…" : t; };
  const locket = (id, px) => { const c = h("canvas", { "aria-hidden": "true" }); c.width = c.height = px || 220; medallion(c.getContext("2d"), c.width, c.height, id); return c; }, faceOf = (id, px) => { const f = F.face(id); return f ? img(f) : locket(id, px); };
  const chip = (id, sub, extra) => btn("kf-face", null, () => person(id), h("span.kf-pic", null, faceOf(id)), h("b", null, id === F.root ? "You" : F.known(id) ? F.first(id) : F.full(id)), sub ? h("small", null, sub) : null, extra || null);

  /* ---------- the sheet everything opens in ---------- */
  /* a tap that opened something is followed by its click: that click is not for what has just appeared under the finger */
  let opened = 0; const early = (e) => { if (e.isTrusted && performance.now() - opened < 320) { e.stopPropagation(); e.preventDefault(); } };
  let sheet = null, body = null, bar = null, from = null, depth = 0, here = null; const shut = () => sheet && !sheet.hidden;
  function make() {
    if (sheet) return; bar = h("p.kf-bar", { "aria-hidden": "true" }); body = h("div.kf-in"); sheet = h("div.kf", { role: "dialog", "aria-modal": "true", tabindex: "-1" }, h("header.kf-top", null, btn("kf-back", "Back", () => close(), "‹ Back"), bar), body); sheet.hidden = true; D.body.append(sheet);
    sheet.addEventListener("click", early, true);
    sheet.addEventListener("scroll", () => sheet.classList.toggle("down", sheet.scrollTop > 260), { passive: true });
    sheet.addEventListener("keydown", (e) => { if (e.key === "Tab") { const f = [...sheet.querySelectorAll("button, a[href], input, select, summary")].filter((x) => x.offsetParent); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && (D.activeElement === a || D.activeElement === sheet)) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && D.activeElement === z) { e.preventDefault(); a.focus(); } } });
  }
  function open(hash, label, build, o = {}) {
    make(); opened = performance.now(); const was = shut(); if (!was) from = D.activeElement; if (!o.quiet) { history.pushState({ ...(history.state || {}), kin: ++depth }, "", hash); } here = hash; body.replaceChildren(...[].concat(build()).filter(Boolean)); bar.textContent = label; sheet.setAttribute("aria-label", label); sheet.hidden = false; D.documentElement.classList.add("kin-open"); sheet.classList.remove("down", "turn"); void sheet.offsetWidth; sheet.classList.add("turn"); sheet.scrollTop = 0; sheet.focus({ preventScroll: true });
    if (o.at) { const t = $("#kf-" + o.at, body); if (t) requestAnimationFrame(() => t.scrollIntoView({ block: "start" })); }
  }
  function hide() { if (!sheet) return; sheet.hidden = true; here = null; body.replaceChildren(); D.documentElement.classList.remove("kin-open"); if (from && from.isConnected) from.focus({ preventScroll: true }); from = null; }
  function close() { if (depth > 0) history.back(); else { history.replaceState(history.state, "", location.pathname + location.search); hide(); } }
  /* leave everything that is open at once, then do something on the page underneath */
  function leave(then) { const n = depth; if (n > 0) { addEventListener("popstate", () => setTimeout(then, 0), { once: true }); history.go(-n); } else { hide(); then(); } }
  function route(quiet) {
    let t = location.hash.slice(1); try { t = decodeURIComponent(t); } catch (_) { /* as it stands */ } if (PRE) { if (!t.startsWith(PRE)) return false; t = t.slice(PRE.length); } if (/^P-/.test(t) && F.P[t]) return person(t, null, quiet), true; const m = /^story-([a-z]+)(?:-(\d+))?$/.exec(t); if (m && (F.L.stories || []).some((s) => s.id === m[1])) return story(m[1], m[2] != null ? +m[2] : null, quiet), true; if (window.KINROOM && /^month(?:-\d{4}-\d\d)?$/.test(t)) return month(t.length > 5 ? t.slice(6) + "-01" : null, quiet), true; return false;
  }
  addEventListener("popstate", (e) => { if (vw && !vw.hidden) { depth = (e.state && e.state.kin) || 0; hideView(); if ("#" + location.hash.slice(1) === here || (!location.hash && !here)) return; } depth = (e.state && e.state.kin) || 0; if (!route(true)) hide(); });
  D.addEventListener("keydown", (e) => { if (e.key !== "Escape") return; if (vw && !vw.hidden) { e.preventDefault(); closeView(); } else if (shut()) { e.preventDefault(); close(); } });

  /* ---------- one life ---------- */
  const STATUS = { possible: "How this person joins the family is not certain: it comes from family trees other people have put together, and nobody has proved it yet.", inferred: "Nobody has given this person a name yet." };
  const head = (id, t, note) => h("header.kf-h", { id: "kf-" + id }, h("h3", null, t), note ? h("p", null, note) : null);
  function lead(id) {
    const m = F.FACE[id], all = F.photos(id), i = m ? all.find((x) => x.img === m.img) || { img: m.img, cap: m.caption, when: m.when } : all.find((x) => x.kind === "photo" && x.w > 300 && !/^M-convoy/.test(x.id)); if (!i) return h("div.kf-lead.kf-locket", null, locket(id, 520));
    const im = img(DOCS + i.img + ".webp", { eager: true, alt: F.plain(i.cap) }); im.addEventListener("load", () => { im.style.maxWidth = `min(100%, ${Math.round(im.naturalWidth * 1.7)}px)`; }); return h("figure.kf-lead", null, btn("kf-leadb", "Open the picture", () => view(all.length ? all : [i], Math.max(0, all.indexOf(i))), h("span.kf-blur", { style: `background-image:url(${DOCS}t/${i.img}.webp)`, "aria-hidden": "true" }), im), h("figcaption", null, F.plain(i.cap)));
  }
  function about(id) { const p = F.P[id], t = F.plain([p.summary, p.note].filter(Boolean).join(" ")); if (!t) return null; const S = t.split(/(?<=[.!?]["”']?)(?<!\b(?:Mr|Mrs|Ms|Dr|St|Sr|Jr|No|Co|[A-Z])\.) (?=[A-Z"“])/), short = S.slice(0, 2).join(" "), more = S.slice(2).join(" "); return h("div.kf-about", null, h("p", null, short), more.length > 40 ? h("details", null, h("summary", null, "More of what is known"), h("p", null, more)) : more ? h("p", null, more) : null); }
  function timeline(id) {
    const L = F.life(id); if (!L.length) return null; const done = new Set(); return h("section", null, head("life", id === F.root ? "Your life so far" : `${F.first(id)}'s life`), h("ol.kf-line", null, ...L.map((x) => { const pp = []; for (const s of x.papers) for (const i of s.img.slice(0, 1)) if (!done.has(i) && !["S-aerial", "S-fs-portraits", "S-glenda-photo"].includes(s.id) && pp.length < 2) { done.add(i); pp.push([s, i]); }
      const say = x.say.replace(/\.$/, "") === x.what ? "" : x.say; return h("li", null, h("time", null, x.when), h("b", null, x.what), h("p", null, say), x.where && x.where.replace(/ \(.*\)$/, "") !== x.what && !say.includes(x.where.split(/[,(]/)[0].trim()) ? h("p.kf-where", null, x.where) : null, x.sure && !(x.e.confidence === "possible" && F.P[id].status === "possible") ? h("p.kf-doubt", null, x.sure) : null, pp.length ? h("div.kf-proof", null, ...pp.map(([s, i]) => btn("kf-scan", `Read: ${s.short}`, () => paper(s.id, i), img(`${DOCS}t/${i}.webp`), h("span", null, s.short)))) : null); })));
  }
  function person(id, at, quiet) {
    if (!F.P[id]) return; const p = F.P[id], name = F.full(id), y = F.years(id), rel = F.rel(id), K = F.kin(id), pics = F.photos(id), docs = F.papers(id), home = F.lived(id), ar = F.around(id), st = F.STORY[id] || [], said = F.SAID[id], qs = F.openQs(id), con = F.weighed(id), day = window.KINROOM ? F.onDay(KINROOM.today().slice(5)).find((d) => d.who.includes(id)) : null, doubt = (K.unsure || []).includes(id);
    const wed = (x) => { const w = x.unmarried ? "Partner" : F.P[x.id].sex === "F" ? "Wife" : F.P[x.id].sex === "M" ? "Husband" : "Partner"; return x.ended ? `Former ${w.toLowerCase()}` : w; }, row = (t, ids, f) => (ids.length ? h("div.kf-kin", null, h("h4", null, t), h("div.kf-faces", null, ...ids.map(f || ((q) => chip(q, F.years(q)))))) : null);
    /* a question a person can answer is asked in plain words; a search for the archives is listed under it, folded away */
    const asked = [], look = []; for (const q of qs) { const a = window.KINROOM && KINROOM.ASK.find((x) => x[0] === q.id), t = F.plain(q.q), m = /^([^.?]{12,150}\?)\s*(.*)$/s.exec(t); if (a) asked.push([a[1], t.length > 20 && t.length < 420 && !/^(Search|Find|Order|Request|See)\b/.test(t) && !m ? t : m && m[2].length < 420 ? m[2] : ""]); else if (m) asked.push([m[1], m[2].length < 420 ? m[2] : ""]); else if (t.length > 20) look.push(t); }
    const page = () => [
      lead(id),
      h("div.kf-name", null, h("h2", null, id === F.root ? "You" : name), h("p.kf-years", null, [y, rel && id !== F.root ? rel : id === F.root ? name : ""].filter(Boolean).join(" · ")), day ? h("p.kf-said", null, F.daySay(day, +KINROOM.today().slice(0, 4)) + ".") : said ? h("p.kf-said", null, said[0]) : null, STATUS[p.status] || doubt ? h("p.kf-doubt", null, STATUS[p.status] || "Whose child this is has not been proved yet.") : null, about(id)),
      timeline(id),
      pics.length > 1 || (pics.length && !F.FACE[id]) ? h("section", null, head("pics", "Pictures", pics.length > 2 ? "Swipe along; tap one to see it whole" : ""), h("div.kf-pics", null, ...pics.map((i, n) => btn("kf-print", F.plain(i.cap), () => view(pics, n), img(`${DOCS}${(i.w || 999) > 420 ? "t/" : ""}${i.img}.webp`), h("span", null, i.when || ""))))) : null,
      docs.length ? h("section", null, head("papers", "The papers", "What proves it. Tap to read the page"), h("div.kf-pics.kf-docs", null, ...docs.map((d) => btn("kf-print", d.title, () => paperOf(d), img(`${DOCS}t/${d.img}.webp`), h("span", null, d.title))))) : null,
      home.length || ar.length ? h("section", null, head("home", home.length ? "Where" : "Places in this story"), home.length ? h("ul.kf-places", null, ...home.map((x) => h("li", null, h("b", null, x.place.name), h("span", null, `${x.what}, ${x.when}`)))) : null, ar.length ? h("div.kf-pics.kf-wide", null, ...ar.map((i, n) => btn("kf-print", F.plain(i.cap), () => view(ar, n), img(`${DOCS}t/${i.img}.webp`), h("span", null, brief(i.cap).split(",")[0])))) : null) : null,
      h("section", null, head("kin", "Who they belong to".replace("they belong", id === F.root ? "you belong" : p.sex === "F" ? "she belongs" : p.sex === "M" ? "he belongs" : "they belong"), "Tap a face to go to that person"),
        row(K.parents.length > 1 ? "Mother and father" : "A parent", K.parents), row(K.partners.length > 1 ? "Married to" : K.partners.length ? wed(K.partners[0]) : "", K.partners, (x) => chip(x.id, K.partners.length > 1 && x.ended ? wed(x) : F.years(x.id))), row(K.children.length > 1 ? "Children" : "A child", K.children), row(K.siblings.length > 1 ? "Brothers and sisters" : F.P[K.siblings[0]] && F.P[K.siblings[0]].sex === "F" ? "A sister" : "A brother", K.siblings),
        !K.parents.length && !K.partners.length && !K.children.length && !K.siblings.length ? h("p.kf-none", null, "No family is on record yet.") : null),
      st.length ? h("section", null, head("stories", "In the family's stories"), h("div.kf-tales", null, ...st.map(({ s, c, i }) => btn("kf-tale", null, () => story(s.id, i), h("small", null, c.when), h("b", null, c.title), h("span", null, s.title.split(":")[0]))))) : null,
      asked.length || look.length || con.length ? h("section", null, head("ask", "Still not known"), asked.length ? h("ul.kf-ask", null, ...asked.map(([t, more]) => h("li", null, h("b", null, t), more ? h("p", null, more) : null))) : null,
        look.length ? h("details.kf-weigh", null, h("summary", null, look.length > 1 ? "Records still to find" : "A record still to find"), h("ul", null, ...look.map((t) => h("li", null, t)))) : null,
        con.length ? h("details.kf-weigh", null, h("summary", null, "Where the records disagreed"), ...con.map((c) => h("div", null, h("b", null, F.plain(c.q)), h("p", null, c.status === "open" ? `Not settled. ${F.plain(c.conclusion)}` : F.plain(c.conclusion))))) : null) : null,
      h("nav.kf-on", { "aria-label": "More about this person" }, window.KINWALK ? btn("kf-src", null, () => leave(() => KINWALK.go(id)), "Go to this place in the tree") : h("a", { href: BASE + "tree/#" + id }, "See this place in the tree"), pics.length ? h("a", { href: BASE + "album/#" + id }, "In the album") : null, BASE ? null : btn("kf-src", null, () => { hide(); depth = 0; history.replaceState(history.state, "", location.pathname + location.search); const t = $('.pk-tabs [aria-controls="ln-tree"]'), nav = $('#kin-workspaces [data-mode="lineage"]'); if (nav) nav.click(); if (t) t.click(); if (window.KIN_LINEAGE_UI) KIN_LINEAGE_UI.pick(id); const d = $("#ln-dossier"); if (d) d.scrollIntoView({ block: "start" }); }, "Every source, and add what you know")),
    ];
    open("#" + PRE + id, id === F.root ? "You" : name, page, { quiet, at });
  }

  /* ---------- a story, in chapters ---------- */
  function story(id, ch, quiet) {
    const s = (F.L.stories || []).find((x) => x.id === id); if (!s) return; const all = F.L.stories, nx = all[(all.indexOf(s) + 1) % all.length], pic = (c) => { const o = (c.src || []).flatMap((q) => ((F.SRC[q] || {}).img || []).slice(0, 1).map((i) => ({ i, t: F.SRC[q].short, go: () => (q === "S-glenda-photo" ? view(F.photos("P-glenda"), 0) : paper(q, i)) }))).concat((c.album || []).map((q) => F.ITEM[q]).filter((i) => i && !F.remote(i)).map((i) => ({ i: i.img, t: brief(i.cap), go: () => view([i], 0) }))); return o.length ? h("div.kf-pics.kf-docs", null, ...o.map((x) => btn("kf-print", x.t, x.go, img(`${DOCS}t/${x.i}.webp`), h("span", null, x.t)))) : null; };
    open(`#${PRE}story-${id}${ch != null ? "-" + ch : ""}`, s.title.split(":")[0], () => [
      h("div.kf-name.kf-story", null, h("p.kf-years", null, `${s.side === "mother" ? "Your mother's side" : "Your father's side"} · ${s.span}`), h("h2", null, s.title), h("p.kf-said", null, F.plain(s.lead))),
      ...s.chapters.map((c, i) => h("section.kf-ch", { id: "kf-c" + i }, h("p.kf-when", null, c.when), h("h3", null, c.title), pic(c), h("p.kf-text", null, F.plain(c.text)), (c.people || []).length ? h("div.kf-faces", null, ...c.people.filter((q) => F.P[q]).map((q) => chip(q, F.rel(q, false).replace(/^Your /, "")))) : null,
        (c.h || []).length ? h("details.kf-weigh", null, h("summary", null, "What was happening around them"), h("ul", null, ...c.h.map(([t, u, n]) => h("li", null, h("a", { href: u, target: "_blank", rel: "noopener" }, t), n ? h("span", null, ": " + F.plain(n)) : null)))) : null)),
      h("nav.kf-on", null, btn("kf-src", null, () => story(nx.id), `Next: ${nx.title.split(":")[0]}`)),
    ], { quiet, at: ch != null ? "c" + ch : null });
  }

  /* ---------- a place ---------- */
  function place(title, item, who) { view([item], 0, { title, who }); }

  /* ---------- the month ---------- */
  function month(at, quiet) {
    const R = window.KINROOM, M = R.month(at), step = (n) => { const d = new Date(M.y, M.m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; }, say = { born: "born", married: "married", landed: "landed in America", died: "died" }, long = (d) => new Date(d + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
    const days = M.weeks.flat().filter(Boolean), go = (n) => { const d = step(n); history.replaceState(history.state, "", "#month-" + d); month(d + "-01", true); }, busy = days.filter((d) => d.family || d.home);
    const pick = (d) => { const t = $("#kf-d" + d.n, body); if (t) { t.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); t.classList.remove("ping"); void t.offsetWidth; t.classList.add("ping"); } };
    open("#month" + (at ? "-" + at.slice(0, 7) : ""), `${M.name} ${M.y}`, () => [h("div.kf-month", null, h("header", null, btn("kf-step", "The month before", () => go(-1), "‹"), h("h2", null, `${M.name} ${M.y}`), btn("kf-step", "The month after", () => go(1), "›")),
      h("div.kf-grid", { role: "group", "aria-label": `${M.name} ${M.y}` }, ...["S", "M", "T", "W", "T", "F", "S"].map((d) => h("span.kf-wd", { "aria-hidden": "true" }, d)), ...M.weeks.flat().map((d) => (!d ? h("span") : d.family || d.home ? btn("kf-day.has" + (d.today ? ".now" : ""), long(d.iso), () => pick(d), h("b", null, d.n), h("i", null, d.family ? h("u.fam") : null, d.home ? h("u.home") : null)) : h("span.kf-day" + (d.today ? ".now" : ""), null, h("b", null, d.n))))),
      h("p.kf-key", null, h("span", null, h("u.fam"), "Family history"), h("span", null, h("u.home"), "On your planner")),
      busy.length ? h("ol.kf-days", null, ...busy.map((d) => h("li", { id: "kf-d" + d.n }, h("h3", null, long(d.iso)), ...(d.family || []).map((x) => { const id = x.who.find((q) => F.FACE[q]) || x.who[0]; return btn("kf-event", null, () => person(id), h("span.kf-pic", null, faceOf(id)), h("span", null, h("small.fam", null, "Family history"), h("b", null, `${F.names(x.who)} ${say[x.kind]}, ${x.y}`), h("em", null, `${F.rel(id)}${M.y > x.y ? `. ${M.y - x.y} years ago` : ""}`), x.sure === "possible" ? h("em", null, "From other people's family trees, not proved") : null)); }), ...(d.home || []).map((t) => h("div.kf-event.plain", null, h("span", null, h("small.home", null, "On your planner"), h("b", null, t))))))) : h("p.kf-none", null, `Nothing in the family's history has a known day in ${M.name}, and your planner is clear.`),
      h("p.kf-key", null, "Only days written in a record are here. Many of the family have a year and no day."),
      h("nav.kf-on", null, btn("kf-src", null, () => { close(); setTimeout(() => { const n = $('#kin-workspaces [data-mode="household"]'); if (n) n.click(); const f = $("#k-item"); if (f) { f.scrollIntoView({ block: "center" }); f.title.focus({ preventScroll: true }); } }, 60); }, "Add a date to your planner")))], { quiet });
  }

  /* ---------- one picture, whole, as it is: pinch or double tap to go close, swipe for the next ---------- */
  let vw = null, vi = null, vc = null, list = [], at = 0, opt = {}, st = { s: 1, x: 0, y: 0 }; const pts = new Map(); let base = null, swipe = null, lastTap = 0;
  const NOTES = "prometheus.kin.albumNotes", notes = () => { try { return JSON.parse(localStorage.getItem(NOTES) || "{}") || {}; } catch (_) { return {}; } };
  function ap(glide) { vi.style.transition = glide ? "transform .22s ease" : "none"; vi.style.transform = `translate(${st.x}px,${st.y}px) scale(${st.s})`; vw.classList.toggle("near", st.s > 1.05); }
  function zoom(k, cx, cy, glide) { const r = vi.parentNode.getBoundingClientRect(), x = cx - r.left - r.width / 2, y = cy - r.top - r.height / 2, s = Math.max(1, Math.min(8, st.s * k)), q = s / st.s; st.x = x - (x - st.x) * q; st.y = y - (y - st.y) * q; st.s = s; if (s === 1) st.x = st.y = 0; ap(glide); }
  function makeView() {
    if (vw) return; vi = h("img", { alt: "", draggable: "false" }); vc = h("div.kinv-cap"); const pane = h("div.kinv-pane", null, vi); vw = h("div.kinv", { role: "dialog", "aria-modal": "true", tabindex: "-1" }, pane, btn("kinv-x", "Close", () => closeView(), "×"), btn("kinv-n.prev", "The one before", () => step(-1), "‹"), btn("kinv-n.next", "The next one", () => step(1), "›"), vc); vw.hidden = true; D.body.append(vw); vw.addEventListener("click", early, true);
    pane.addEventListener("wheel", (e) => { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.0018), e.clientX, e.clientY); }, { passive: false });
    pane.addEventListener("pointerdown", (e) => { try { pane.setPointerCapture(e.pointerId); } catch (_) { /* made by a script */ } pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) { swipe = { x: e.clientX, y: e.clientY, sx: st.x, sy: st.y, t: e.timeStamp }; base = null; } else if (pts.size === 2) { const [a, b] = [...pts.values()]; base = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) }; swipe = null; } });
    pane.addEventListener("pointermove", (e) => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (base && pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); zoom(d / base.d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); base.d = d; } else if (swipe) { const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y; if (st.s > 1.02) { st.x = swipe.sx + dx; st.y = swipe.sy + dy; ap(); } else { st.x = list.length > 1 ? dx : dx * 0.2; st.y = Math.max(0, dy) * 0.6; ap(); } } });
    const up = (e) => { if (!pts.delete(e.pointerId)) return; if (pts.size) { base = null; return; } if (!swipe) return; const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y, far = Math.hypot(dx, dy), fast = e.timeStamp - swipe.t < 300; swipe = null; if (st.s > 1.02) { if (far < 8 && fast) tapAt(e); return; } if (far < 8) { st.x = st.y = 0; ap(); if (fast) tapAt(e); return; } if (list.length > 1 && Math.abs(dx) > (fast ? 34 : 90) && Math.abs(dx) > Math.abs(dy)) { step(dx < 0 ? 1 : -1); return; } if (dy > 120 && dy > Math.abs(dx)) { closeView(); return; } st.x = st.y = 0; ap(true); };
    const tapAt = (e) => { if (e.timeStamp - lastTap < 320) { lastTap = 0; if (st.s > 1.05) { st = { s: 1, x: 0, y: 0 }; ap(true); } else zoom(2.8, e.clientX, e.clientY, true); } else { lastTap = e.timeStamp; } };
    pane.addEventListener("pointerup", up); pane.addEventListener("pointercancel", (e) => { pts.delete(e.pointerId); swipe = base = null; st = { s: 1, x: 0, y: 0 }; ap(true); });
    vw.addEventListener("keydown", (e) => { if (e.target.closest("input")) return; if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); if (e.key === "Tab") { const f = [...vw.querySelectorAll("button, a[href], input")].filter((x) => x.offsetParent), a = f[0], z = f[f.length - 1]; if (e.shiftKey && D.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && D.activeElement === z) { e.preventDefault(); a.focus(); } } });
  }
  function step(d) { if (list.length < 2) return; at = (at + d + list.length) % list.length; paint(); }
  function paint() {
    const i = list[at]; st = { s: 1, x: 0, y: 0 }; ap(); vi.classList.remove("in"); vi.src = DOCS + i.img + ".webp"; void vi.offsetWidth; vi.classList.add("in"); const cap = i.paper ? i.title : F.plain(i.cap), who = (opt.who || i.ppl || []).filter((q) => F.P[q]); vi.alt = cap; vw.setAttribute("aria-label", cap);
    for (const b of vw.querySelectorAll(".kinv-n")) b.hidden = list.length < 2; const saved = i.who && notes()[i.id];
    vc.replaceChildren(...[opt.title ? h("h2", null, opt.title) : i.paper ? h("h2", null, i.title) : null, i.when ? h("p.kinv-when", null, i.when) : null, i.paper ? null : h("p", null, cap),
      i.paper && (i.read || i.cite) ? h("details", null, h("summary", null, i.read ? "Read it in type" : "Where it is kept"), i.read ? h("p", null, F.plain(i.read)) : null, i.cite ? h("p.kinv-cite", null, F.plain(i.cite)) : null, i.url ? h("a", { href: i.url, target: "_blank", rel: "noopener" }, "Open the record") : null) : null,
      i.who ? h("form.kinv-who", { onsubmit: (e) => { e.preventDefault(); const a = notes(), v = e.target.who.value.trim(); if (v) a[i.id] = { ...(a[i.id] || {}), who: v, updated: PK.day() }; else delete a[i.id]; try { localStorage.setItem(NOTES, JSON.stringify(a)); PK.toast(v ? "Kept on this phone, with the picture" : "Taken off"); } catch (_) { PK.toast("This phone has no room to keep it"); } } }, h("label", null, h("span", null, "Do you know who this is?"), h("input", { name: "who", maxlength: "100", value: saved ? saved.who || "" : "", placeholder: "A name, and who told you", autocomplete: "off" })), h("button", { type: "submit" }, "Keep it")) : null,
      who.length ? h("div.kf-faces", null, ...who.slice(0, 12).map((q) => btn("kf-face", null, () => { const id = q; hideView(); if (history.state && history.state.kinView) history.replaceState({ ...history.state, kinView: false }, ""); person(id); }, h("span.kf-pic", null, faceOf(q)), h("b", null, F.first(q))))) : null].filter(Boolean));
    if (list.length > 1) { const n = new Image(); n.src = DOCS + list[(at + 1) % list.length].img + ".webp"; }
  }
  let vfrom = null;
  function view(l, n, o) { if (!l || !l.length || !l[0]) return; makeView(); opened = performance.now(); list = l; at = n || 0; opt = o || {}; vfrom = D.activeElement; history.pushState({ ...(history.state || {}), kin: ++depth, kinView: true }, "", location.href); vw.hidden = false; D.documentElement.classList.add("kin-open"); paint(); vw.focus({ preventScroll: true }); }
  function hideView() { if (!vw || vw.hidden) return; vw.hidden = true; vi.removeAttribute("src"); pts.clear(); if (!shut()) D.documentElement.classList.remove("kin-open"); if (vfrom && vfrom.isConnected) vfrom.focus({ preventScroll: true }); vfrom = null; }
  function closeView() { if (depth > 0) history.back(); else hideView(); }
  const paperOf = (d) => view([{ ...d, paper: true }], 0);
  function paper(sid, im) { const s = F.SRC[sid]; if (!s || !s.img) return; view(s.img.map((i, n) => ({ img: i, paper: true, title: s.short + (s.img.length > 1 ? `, page ${n + 1}` : ""), read: s.read || "", cite: s.cite || "", url: s.url || "", when: s.year ? String(s.year) : "" })), Math.max(0, s.img.indexOf(im))); }

  window.KINPAGES = { person, story, month, view, paper, place, medallion, locket, close, get open() { return shut() ? here : null; }, get viewing() { return vw && !vw.hidden ? list[at].img : null; } };
  const start = () => route(true); if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", start, { once: true }); else start();
})();
