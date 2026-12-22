/* Chronicle's book and shelves (21 Dec 2026): what each window opens the book at, the one thing to do next, and the rows below. Three lists
   of pages: "Before you" (the family's stories, from Kin), "Your life" (his trips, from Odyssey, among the memories he has kept here) and
   "Still to come" (dates already on this device's calendar, then questions worth answering). Nothing from elsewhere is stored here. */
(function () {
  "use strict";
  const K = window.CHRONICLE, L = window.CHRONICLE_LINKS; if (!K || !L || !PK.place) return;
  const OD = "../odyssey/photos/", KD = "../kin/lineage/docs/", GA = "../aesthetica/thumbs/", SERIF = 'Georgia, "Iowan Old Style", "Noto Serif", serif', today = PK.ink.today(), at = new Date(today + "T12:00:00"), dayNo = Math.floor(at / 864e5), MD = (d) => `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  /* questions, each with a small one to get started, and a painting from this hub that suits it */
  const ASK = [["A smell from your grandmother's kitchen", "Who was cooking, and what for?", "baker"], ["The first car", "What did it sound like when it started?", "garage"], ["The house you grew up in", "Walk in through the door. What do you see first?", "hearth"], ["A teacher you still think about", "What did they say that stayed?", "lesson"], ["The day you became a dad", "What was the weather doing?", "dawn"], ["The first job", "Who showed you how it was done?", "smith"], ["The best meal you ever had", "Where were you sitting?", "supper"], ["A song that takes you back", "Back to where, and with whom?", "trio"], ["The longest drive", "Who was in the car?", "odyssey"], ["Somebody who helped you", "Do they know?", "kin"], ["A dog you loved", "How did it get its name?", "artemis"], ["A storm you remember", "Where were you when it hit?", "storm"], ["The holidays when you were small", "What always happened, every year?", "snow"], ["The first night in your own place", "What was in the fridge?", "piano"]];
  const LATER = [["A letter to open in ten years", "Start with where you are sitting.", "mythos"], ["What this year was like", "One good thing, one hard thing, one surprise.", "winter"], ["What you want them to know about you", "The thing you never get round to saying.", "calliope"], ["A place to take them one day", "Why there?", "summer"], ["Something you still want to learn", "What has stopped you so far?", "academia"]];
  const read = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return Array.isArray(v) ? v : []; } catch (_) { return []; } }, roll = (l) => l[((dayNo % l.length) + l.length) % l.length];
  const month = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "long", year: "numeric" }), away = (iso) => { const n = PK.ink.days(today, iso); return n === 0 ? "Today" : n === 1 ? "Tomorrow" : n < 60 ? `In ${n} days` : `In ${Math.round(n / 30.4)} months`; };
  const ask = ([title, nudge, pic]) => ({ key: "q" + title, kind: "ask", kicker: "Not written yet", title, body: nudge, img: `${GA}${pic}.webp`, act: "Write it down", open: () => K.write({ title, nudge }) });

  /* ---------- the three lists ---------- */
  const chapters = L.stories.flatMap((s) => s.ch.map(([when, title, body, img, cap], i) => ({ key: `s${s.id}${i}`, kind: "story", kicker: when, title, body, img: img ? `${KD}${img}.webp` : null, cap, from: s.title, act: "Read it", open: (b) => K.read({ kind: "story", id: s.id, at: i }, b) })));
  function life() {
    const T = L.trips.map((t) => ({ key: "t" + t.id, kind: "trip", sort: t.start, kicker: month(t.start), title: t.name, body: `${t.dest}. ${t.n === 1 ? "One photo" : t.n + " photos"} to look through.`, img: `${OD}${t.pic}.webp`, cap: t.cap, act: "Look through it", trip: t, open: (b) => K.read({ kind: "trip", id: t.id }, b) }));
    const M = K.memories().filter((m) => !m.draft && m.range).map((m) => ({ key: "m" + m.id + m.edited, kind: "memory", sort: m.range.from, kicker: m.range.label, title: m.title, body: m.text.replace(/\s+/g, " "), big: [m.range.label, m.place || ""], act: "Read it", open: () => K.openMemory(m.id) }));
    return [...T, ...M].sort((a, b) => a.sort.localeCompare(b.sort));
  }
  function ahead() {
    const till = PB.addDays(today, 400), seen = new Set(), l = [...read("prometheus.odyssey.trips").filter((t) => t && t.name && t.start > today && t.start <= till).map((t) => ({ date: t.start, title: t.name, source: "odyssey" })), ...PB.deadlines.upcoming(400, today)].filter((d) => d.title && !/midas|money|atlas|aegis|bastion/.test(d.source || "") && !/\b(tax|irs|1040|bill|payment)\b/i.test(d.title)).sort((a, b) => a.date.localeCompare(b.date)).filter((d) => { const k = d.date + String(d.title).toLowerCase().slice(0, 12); return !seen.has(k) && seen.add(k); }).slice(0, 10);
    const known = (window.PK_RECORDS || { pillars: {} }).pillars;
    return [...l.map((d) => { const p = String(d.source || "").split("-")[0], w = new Date(d.date + "T12:00:00"), go = known[p] && known[p].route; return { key: "d" + d.date + d.title, kind: "date", kicker: away(d.date), title: String(d.title), body: w.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) + (go ? `. Kept in ${K.nameOf(p)}.` : "."), big: [String(w.getDate()), w.toLocaleDateString("en-US", { month: "long" }), w.toLocaleDateString("en-US", { weekday: "long" })], act: go ? `See it in ${K.nameOf(p)}` : "Write about it", open: () => { if (go) location.href = "../../" + go; else K.write({ title: String(d.title), when: d.date }); } }; }), ...LATER.map(ask)];
  }
  const LIST = [() => chapters, life, ahead]; let memo = [null, null, null], first = [null, null, null];
  const list = (s) => memo[s] || (memo[s] = LIST[s]());
  function start(s) {
    const l = list(s); if (s === 2) return 0; if (s === 0) { const md = MD(at), k = (L.days[md] || []).find((d) => d[1] === "k"), i = k ? l.findIndex((e) => e.body.includes(String(k[0])) && e.img) : -1; return i >= 0 ? i : l.indexOf(roll(l.filter((e) => e.img))); }
    const near = (iso, o) => MD(new Date(+new Date(iso + "T12:00:00") + o * 864e5)), t = l.findIndex((e) => e.trip && MD(at) >= near(e.trip.start, -3) && MD(at) <= near(e.trip.end, 3)); return t >= 0 ? t : Math.max(0, l.indexOf(roll(l.filter((e) => e.trip))));      /* a trip he was on at this time of year, else a different one each day */
  }
  const WORD = ["Before you", "Your life", "Still to come"]; let sec = 1, cur = null, touched = false, PL = null;
  K.WORD = WORD; K.pages = list; K.startAt = (s) => (first[s] == null ? (first[s] = Math.max(0, start(s))) : first[s]);
  K.show = (s, e) => { sec = s; cur = e; touched = true; if (PL) PL.refresh(); }; K.current = () => ({ sec, e: cur || (cur = list(1)[K.startAt(1)]) }); K.openCurrent = (by) => { const c = K.current().e; if (c) c.open(by); };

  /* ---------- small pictures for the rows ---------- */
  const sheet = (g, w, h) => { const b = g.createLinearGradient(0, 0, w, h); b.addColorStop(0, "#efdcb6"); b.addColorStop(1, "#d6b67f"); g.fillStyle = b; g.fillRect(0, 0, w, h); const r = PK.ink.rand(9); g.fillStyle = "rgba(110,70,25,.08)"; for (let i = 0; i < 260; i++) g.fillRect(r() * w, r() * h, 1 + r() * 6, 0.8); g.strokeStyle = "rgba(140,92,34,.55)"; g.lineWidth = 2; g.strokeRect(13, 13, w - 26, h - 26); };
  const yearCard = (y, sub, red) => ({ sig: y + sub, draw(g, w, h) { sheet(g, w, h); g.textAlign = "center"; g.fillStyle = "#33200f"; g.font = `600 ${h * 0.4}px ${SERIF}`; g.fillText(String(y), w / 2, h * 0.58); g.fillStyle = red ? "#a8432e" : "#2c4a66"; g.font = `italic 500 ${h * 0.115}px ${SERIF}`; g.fillText(sub, w / 2, h * 0.78); } });
  const pageCard = (m) => ({ sig: m.id + m.edited, draw(g, w, h) { sheet(g, w, h); g.fillStyle = "#a8432e"; g.font = `italic 500 22px ${SERIF}`; g.fillText((m.range && m.range.label) || m.when || "Not dated yet", 34, 62); g.fillStyle = "#33200f"; g.font = `500 21px ${SERIF}`; let l = "", y = 104; for (const t of (m.text || "Nothing written yet.").replace(/\s+/g, " ").split(" ")) { const n = l ? l + " " + t : t; if (g.measureText(n).width > w - 68) { g.fillText(l, 34, y); y += 31; l = t; if (y > h - 34) break; } else l = n; } if (y <= h - 34) g.fillText(l, 34, y); } });

  /* this day in other years: his own photos first, then the family, then the world; near days when the day itself is empty */
  function thisDay() {
    /* a shelf to wander along: the darkest days stay in the Athenaeum when there is enough else */
    const sad = /kill|holocaust|massacre|disaster|execut|death|expulsion|lynch|bomb|invasion/i, all = [], out = [], rank = { p: 0, k: 1, h: 2 };
    for (let n = 0; n <= 42 && out.length < 8; n++) { const o = n % 2 ? (n + 1) / 2 : -n / 2, d = new Date(+at + o * 864e5); let shots = 0; for (const x of (L.days[MD(d)] || []).slice().sort((a, b) => rank[a[1]] - rank[b[1]])) { if (x[1] === "p" && shots++ > 1) continue; all.push({ x, d, o }); if (x[1] !== "h" || !sad.test(x[3])) out.push({ x, d, o }); } }
    if (out.length < 3) out.splice(0, 9, ...all);
    const exact = out.some((e) => !e.o); return { exact, items: out.slice(0, 8).map(({ x, d }) => { const [y, k, id, title, pic] = x, when = d.toLocaleDateString("en-US", { month: "long", day: "numeric" }), t = k === "k" ? title.split(": ") : null; return { id: k + id + (pic || "") + y, title: k === "k" ? t[0] : title, sub: k === "k" ? t.slice(1).join(": ") : `${when}, ${y}`, art: k === "p" ? { src: `${OD}t/${pic}.webp` } : yearCard(y, when, k === "k"), open: (b) => (k === "p" ? K.read({ kind: "trip", id, pic }, b) : k === "h" ? K.read({ kind: "event", id, title, year: y, when: `${when}, ${y}` }, b) : L.faces.some((f) => f.id === id) ? K.read({ kind: "person", id }, b) : (location.href = `../kin/tree/#${id}`)) }; }) };
  }

  K.place = function (scene) {
    const day = thisDay(), turnAsk = ASK.map((_, i) => ASK[(i + dayNo) % ASK.length]);
    PL = PK.place({
      scene,
      now() {
        const d = K.unfinished()[0]; if (d && !touched) { const t = (d.text || "").replace(/\s+/g, " "); return { kicker: "You were writing", title: d.title || "A memory without a title yet", sub: t ? (t.length > 110 ? t.slice(0, 109).trim() + "…" : t) : "Nothing written yet. One line is enough.", action: "Keep writing", go: () => K.write({ id: d.id }), also: { label: "Read", go: () => K.openCurrent() } }; }
        const { sec: s, e } = K.current(); return { kicker: e.kind === "ask" ? WORD[s] : `${WORD[s]} · ${e.kicker}`, title: e.title, sub: e.body.length > 120 ? e.body.slice(0, 118).replace(/\s+\S*$/, "") + "…" : e.body, action: e.act, go: () => e.open(), ...(e.kind === "ask" ? {} : { also: { label: "Write", go: () => { const a = turnAsk[0]; K.write({ title: a[0], nudge: a[1] }); } } }) };
      },
      shelves() {
        const un = K.unfinished(), kept = K.memories().filter((m) => !m.draft).sort((a, b) => String(b.edited).localeCompare(String(a.edited)));
        return [
          un.length > 1 ? { id: "drafts", title: "Not finished yet", shape: "square", items: un.map((m) => ({ id: m.id, title: m.title || "No title yet", art: pageCard(m), open: () => K.write({ id: m.id }) })) } : null,
          { id: "trips", title: "Places you've been", note: "Your own photos", shape: "wide", items: L.trips.slice().reverse().map((t) => ({ id: t.id, title: t.name, sub: month(t.start), art: { src: `${OD}t/${t.pic}.webp` }, open: (b) => K.read({ kind: "trip", id: t.id }, b) })) },
          { id: "ask", title: "Write something down", note: "One line is enough", shape: "square", items: turnAsk.map(([title, nudge, pic]) => ({ id: pic, title, art: { src: `${GA}${pic}.webp` }, open: () => K.write({ title, nudge }) })) },
          kept.length ? { id: "kept", title: "Written by you", note: "Only on this device", shape: "square", items: kept.slice(0, 20).map((m) => ({ id: m.id, title: m.title, sub: m.range ? m.range.label : "", art: pageCard(m), open: () => K.openMemory(m.id) })) } : null,
          { id: "stories", title: "How they got here", note: "Your family, told from its records", shape: "wide", items: L.stories.map((s) => { const c = s.ch.filter((x) => x[3]), p = { termenas: 3, pavia: 1, kirkland: 0, culberson: 4, seconder: 0, colonial: 0 }[s.id], img = c[p] && c[p][3]; return { id: s.id, title: s.title, sub: s.span, art: img ? { src: `${KD}${img}.webp` } : yearCard(s.span.slice(0, 4), s.title.split(":")[0]), open: (b) => K.read({ kind: "story", id: s.id }, b) }; }) },
          { id: "faces", title: "The people before you", shape: "square", items: L.faces.map((f) => ({ id: f.id, title: f.name, art: { src: `${KD}${f.face}.webp` }, open: (b) => K.read({ kind: "person", id: f.id }, b) })) },
          { id: "day", title: day.exact ? "On this day" : "Around this time, in other years", shape: "wide", items: day.items }
        ];
      },
      desk: { title: "Your own memories", note: "Private, and only on this device" }
    });
    addEventListener("pk:store", () => { memo = [memo[0], null, null]; }); return PL;
  };
})();
