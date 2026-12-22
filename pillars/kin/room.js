/* Kin's room (22 Dec 2026): who is at the window, what the month holds, the one thing to do next, and the shelves. The scene is scene.js, a
   person's page, the picture viewer, the stories and the month are pages.js, the family itself is family.js. window.KINROOM */
(function () {
  "use strict";
  const F = window.KINFAM; if (!F || !window.PK || !PK.place) return;
  const S = PK.store("kin"), Q = new URLSearchParams(location.search), DOCS = "lineage/docs/", today = () => { const q = Q.get("today"); return /^\d{4}-\d{2}-\d{2}$/.test(q || "") ? q : PK.day(); };

  /* ---------- who is at the window: a photograph (scene/visitors.py), where each face is behind the glass (x, y, width, height), and who that is ----------
     a face with no name here is someone the family has not put on the tree, or has not named: it opens the picture instead */
  const VISITORS = [
    { id: "ada-charlie-callie", pic: "M-ada-charlie-callie-1988", name: "Ada, Charlie and Callie", faces: [[29, 100, 62, 76], [146, 96, 62, 80], [272, 112, 74, 100]], who: ["P-ada", "P-charliec", "P-callie"] },
    { id: "peter", pic: "M-peter-family-postcard", name: "Peter Culberson and his family", faces: [[120, 125, 34, 60], [95, 78, 32, 36], [152, 84, 32, 36], [35, 57, 34, 48], [46, 124, 28, 42], [75, 178, 28, 34]], who: ["P-peterc"] },
    { id: "glenda", pic: "M-glenda", name: "Glenda", faces: [[78, 100, 56, 88]], who: ["P-glenda"] },
    { id: "bill-mary", pic: "M-bill-mary-portrait", name: "Bill and Mary", faces: [[118, 90, 86, 106], [12, 142, 86, 92]], who: ["P-billc", "P-marytt"] },
    { id: "charlie-elizabeth", pic: "M-charlie-elizabeth-studio", name: "Charlie and Elizabeth", faces: [[268, 12, 134, 182], [72, 138, 128, 200]], who: ["P-charliec"] },
    { id: "chester-ada", pic: "M-chester-ada-1950s", name: "Chester and Ada", faces: [[171, 109, 34, 46], [274, 117, 42, 52]], who: ["P-chester", "P-ada"] },
    { id: "joe", pic: "M-uncle-joe-army", name: "Uncle Joe", faces: [[50, 148, 100, 114]], who: [] },
    { id: "etta", pic: "M-etta-fur-collar", name: "Etta", faces: [[98, 50, 44, 64]], who: [] },
    { id: "ada-91", pic: "M-ada-at-91", name: "Ada and Charlie", faces: [[126, 158, 54, 66], [66, 114, 54, 66]], who: ["P-ada", "P-charliec"] },
    { id: "elizabeth", pic: "M-elizabeth-1939", name: "Elizabeth", faces: [[62, 78, 88, 122]], who: [] },
    { id: "boys", pic: "M-ron-larry-david-yard", name: "Ron, Larry and David", faces: [[94, 124, 52, 80], [31, 33, 52, 68], [85, 67, 52, 50]], who: [] },
    { id: "claude-maude", pic: "M-claude-and-maude", name: "Claude and Maude", faces: [[102, 92, 104, 120], [298, 150, 108, 106]], who: [] },
    { id: "bob", pic: "M-bob", name: "Bob Culberson", faces: [[117, 70, 40, 60]], who: [] },
  ].filter((v) => F.ITEM[v.pic] || (F.L.media || []).some((m) => m.id === v.pic));
  const itemOf = (id) => F.ITEM[id] || F.photos("P-glenda").find((i) => i.id === id) || null;
  /* the album's own words for a picture, as far as the first stop, without its notes to itself */
  const words = (cap) => { const t = String(cap || "").replace(/ \([^)]*\)/g, ""), m = /^(.+?)(?:[.;:](?:\s|$))/.exec(t); return (m ? m[1] : t).replace(/[.\s]+$/, "").replace(/^"([^"]+)"$/, "$1"); };
  let turn = null; function visitor(step) { const want = VISITORS.findIndex((v) => v.id === Q.get("window")); if (turn === null) turn = want >= 0 ? want : (((+S.get("window", -1) || 0) + 1) % VISITORS.length + VISITORS.length) % VISITORS.length; else turn = (turn + step) % VISITORS.length; const v = VISITORS[turn]; if (Q.get("still") !== "1") try { S.set("window", turn); } catch (_) { /* a full store changes nothing here */ } return v; }

  /* ---------- the month: family days and what the planner on this phone holds, always kept apart ---------- */
  const iso = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`, add = (d, n) => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + n); return PK.day(x); };
  function planner(day) {
    const K = window.KIN && KIN.data ? KIN.data() : null; if (!K) return []; const out = [], who = (id) => (K.people.find((p) => p.id === id) || {}).name || "";
    for (const i of K.items) if (i.date === day) out.push([i.time, i.title, who(i.who) && `for ${who(i.who)}`].filter(Boolean).join(" · ")); for (const s of K.school) if (s.due === day) out.push(`${s.title} · from Records`);
    for (const t of K.trips) if (t.start && t.start <= day && (t.end || t.start) >= day && (t.start === day || day.endsWith("-01"))) out.push(`${t.name || t.dest} · trip`); for (const p of K.people) if (p.born && p.born.slice(5) === day.slice(5) && day >= p.born) out.push(`${p.name} turns ${+day.slice(0, 4) - +p.born.slice(0, 4)}`);
    if (K.schoolCal) for (const c of K.schoolCal.days) if (c.closed && c.from === day) out.push(`No school: ${c.name}`); return out;
  }
  function month(at) {
    const t = today(), [y, m] = (at || t).split("-").map(Number), first = new Date(y, m - 1, 1).getDay(), n = new Date(y, m, 0).getDate(), weeks = []; let w = Array(first).fill(null);
    for (let d = 1; d <= n; d++) { const k = iso(y, m, d), fam = F.onDay(k.slice(5)).filter((x) => x.y <= y), home = planner(k); w.push({ n: d, iso: k, today: k === t, family: fam.length ? fam : null, home: home.length ? home : null }); if (w.length === 7) { weeks.push(w); w = []; } } if (w.length) weeks.push(w.concat(Array(7 - w.length).fill(null))); return { name: F.MONTHS[m - 1], y, m, weeks };
  }

  /* ---------- the next thing ---------- */
  let here = null, PL = null, cap = null; const hero = document.querySelector(".shell > .hero"), h1 = hero && hero.querySelector("h1");
  if (hero) { cap = PK.h("p.kin-cap", { "aria-live": "polite" }); hero.append(cap); }
  function there(v) { here = v; document.body.classList.toggle("kin-there", !!v); if (v && cap) { const i = itemOf(v.pic); cap.replaceChildren(PK.h("b", null, v.name), PK.h("span", null, /\b\d{4}\b|\d0s/.test(words(i.cap)) || !i.when ? words(i.cap) : `${words(i.cap)}, ${i.when}`)); } if (PL) PL.refresh(); }
  const show = () => { location.href = "album/#show"; };
  function meetVisitor(v, n) { const id = v.who[n]; if (id) KINPAGES.person(id); else KINPAGES.view([itemOf(v.pic)], 0); }
  function now() {
    const also = { label: "Play the show", go: show };
    if (here) { const id = here.who[0], i = itemOf(here.pic); return id ? { kicker: "At the window", title: F.full(id), sub: `${F.rel(id)}. ${F.years(id)}`.trim(), action: `Meet ${F.first(id)}`, go: () => KINPAGES.person(id), also } : { kicker: "At the window", title: here.name, sub: `From the album: ${((F.L.album.chapters || []).find((c) => c.id === i.ch) || { title: "the family" }).title}`, action: "See the picture", go: () => KINPAGES.view([i], 0), also }; }
    const m = F.meet(today()), id = m.id; return { kicker: m.day ? "On this day" : "Someone to meet today", title: F.full(id), sub: m.line, action: `Meet ${F.first(id)}`, go: () => KINPAGES.person(id), also };
  }

  /* ---------- the shelves ---------- */
  const thumb = (img) => ({ src: `${DOCS}t/${img}.webp` }), own = F.items.filter((i) => i.ch !== "places" && i.kind === "photo" && !F.remote(i) && i.show !== false);
  const DEC = [["before 1900", (y) => y < 1900, "M-john-martin-family-1890"], ["1900s", (y) => y >= 1900 && y < 1910, "M-bill-culberson-family-1902"], ["1910s", (y) => y >= 1910 && y < 1920, "M-etta-ruby-elizabeth"], ["1920s", (y) => y >= 1920 && y < 1930, "M-etta-feathered-hat"], ["1930s", (y) => y >= 1930 && y < 1940, "M-elizabeth-1939"], ["1940s", (y) => y >= 1940 && y < 1950, "M-ron-larry-david-yard"], ["1950s", (y) => y >= 1950 && y < 1960, "M-culberson-boys"], ["1960s", (y) => y >= 1960 && y < 1970, "M-family-gathering-1960s"], ["1970s and 80s", (y) => y >= 1970 && y < 1990, "M-charlie-elizabeth-studio"], ["1990s and since", (y) => y >= 1990, "M-aug-29-1992"]];
  const PAPERS = [["S-draft", "draft-1917", "Draft card, 1917", "Joseph Termenas"], ["S-enlist", "enlistment-1919", "His army record", "Joseph Termenas"], ["S-nat-cert", "naturalization-cert-1919", "The day he became a citizen", "Joseph Termenas, 1919"], ["S-discharge", "discharge-1919", "Honorable discharge", "Joseph Termenas, 1919"], ["S-manifest-pl", "manifest-1912-a", "A ship's passenger list", "1912. It may be him"], ["S-census-1950-pavia", "census-1950-pavia", "The Pavias in the 1950 census", "Inglis Street, Detroit"], ["S-census-1950-termens", "census-1950-termens", "Della and Barbara at home", "The 1950 census"], ["S-death", "death-1935", "Joseph's death certificate", "Detroit, 1935"], ["S-stone-will", "will-richard-stone-1795", "Richard Stone's will", "Virginia, 1795"], ["S-seconder-arthur-1915", "seconder-arthur-1915", "Arthur asks to become a citizen", "Michigan, 1915"]];
  const ALBUM_PAPERS = [["M-peter-pension-cards", "Peter's widow asks for a pension", "1914"], ["M-martin-cooke-marriage-1885", "A marriage certificate", "McMinn County, 1885"]];
  const PLACES = [["M-ctx-telsiai-cathedral", "Telšiai, Lithuania", "PL-telsiai"], ["M-ctx-ww1-langres", "Langres, France", "PL-langres"], ["M-ctx-detroit-1919", "Detroit", "PL-detroit"], ["M-ctx-polk-courthouse", "Polk County, Tennessee", "PL-polk"], ["M-ctx-athens-sanborn-1907", "Athens, Tennessee", "PL-athens"], ["M-ctx-cahaba-castle-morgan", "Cahaba, Alabama", "PL-cahaba"], ["M-ctx-sault-algoma-central", "Sault Ste. Marie", "PL-sault"], ["M-ctx-monroe-courthouse", "Monroe, Michigan", "PL-monroe"], ["M-ctx-pontiac-clinton-river-1921", "Pontiac, Michigan", null], ["M-ctx-hartshorne-sanborn-1894", "Hartshorne, Oklahoma", "PL-hartshorne"]];
  /* open questions in plain words; each is one of the questions on record (lineage/data.js), named so the page can show it in full */
  const ASK = [["Q11", "Who were Joseph's mother and father in Lithuania?"], ["Q1", "Which ship brought Joseph to New York in August 1912?"], ["Q33", "Where in Malta did the Pavias come from?"], ["Q44", "What year was Della really born?"], ["Q40", "Where was Peter Culberson captured?"], ["Q34", "Who were Arthur Seconder's parents in England?"], ["Q17", "What was corrected on Joseph's death record in 1945?"], ["Q37", "Where did John Martin of Pasquotank come from?"]];
  const note = (id, t) => ({ sig: id, draw(g, w, h) { const r = PK.ink.rand(id.charCodeAt(1) * 97 + id.length * 13 + t.length), b = g.createLinearGradient(0, 0, w, h); b.addColorStop(0, "#efdcb4"); b.addColorStop(1, "#d8b987"); g.fillStyle = b; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? "rgba(110,70,24,.07)" : "rgba(255,248,226,.12)"; g.fillRect(r() * w, r() * h, 2 + r() * 16, 1); } g.strokeStyle = "rgba(120,74,30,.24)"; g.lineWidth = 1.4; for (let y = 74; y < h - 20; y += 38) { g.beginPath(); g.moveTo(24, y); g.lineTo(w - 24, y); g.stroke(); } g.fillStyle = "#3a2412"; g.textAlign = "left"; let fs = 33, L; const wrap = (W) => { const o = []; let l = ""; for (const x of t.split(" ")) { const n = l ? l + " " + x : x; if (g.measureText(n).width > W && l) { o.push(l); l = x; } else l = n; } o.push(l); return o; }; do { fs--; g.font = `italic 500 ${fs}px Georgia, "Noto Serif", serif`; L = wrap(w - 52); } while (L.length > 6 && fs > 22); L.forEach((l, i) => g.fillText(l, 26, 66 + i * 38)); } });
  const medal = (id) => ({ sig: "m" + id, draw(g, w, h) { KINPAGES.medallion(g, w, h, id); } });
  const ALSO = ["P-joseph", "P-della", "P-buster", "P-joy", "P-francis", "P-grace", "P-ggm"];                         // no face kept yet, but a great deal is known about them
  const near = (id) => { const r = F.rel(id, false); return r.length < 21 ? r : F.years(id) || r; };                         // close family by what they are to you, the rest by their years
  function shelves() {
    const face = Object.keys(F.FACE).filter((id) => F.P[id]).sort((a, b) => (F.meet(today()).id === b) - (F.meet(today()).id === a));
    const st = (F.L.stories || []).map((s) => { const pic = { termenas: "M-convoy-1917", pavia: null, kirkland: "M-chester-ada-1950s", culberson: "M-peter-family-postcard", seconder: "M-ctx-barnardo-landing", colonial: "M-ctx-fry-jefferson-1755" }[s.id], i = pic && F.ITEM[pic]; return { id: s.id, title: s.title.split(":")[0], sub: s.span, art: i ? thumb(i.img) : s.cover ? thumb(s.cover) : note(s.id, s.chapters[1].title), open: () => KINPAGES.story(s.id) }; });
    return [
      { id: "faces", title: "Faces", note: "Tap one to open that life", shape: "square", items: [...face.map((id) => ({ id, title: F.first(id), sub: near(id), art: { src: F.face(id) }, open: () => KINPAGES.person(id) })), ...ALSO.map((id) => ({ id, title: F.first(id), sub: near(id), art: medal(id), open: () => KINPAGES.person(id) })), { id: "tree", title: "Everyone", sub: "Walk the family tree", art: { src: "tree/poster.webp" }, open: () => { location.href = "tree/"; } }] },
      { id: "stories", title: "Stories", note: "One for each branch of the family", shape: "wide", items: st },
      { id: "decades", title: "Pictures, decade by decade", shape: "square", items: DEC.map(([t, f, c]) => { const l = own.filter((i) => f(i.y)).sort((a, b) => a.y - b.y); return l.length ? { id: t, title: t[0].toUpperCase() + t.slice(1), sub: l.length === 1 ? "One picture" : `${l.length} pictures`, art: thumb((F.ITEM[c] || l[0]).img), open: () => KINPAGES.view(l, 0) } : null; }).filter(Boolean).concat({ id: "album", title: "The whole album", sub: "In chapters, with a show", art: thumb("fam-dad-and-aunt-maude"), open: () => { location.href = "album/"; } }) },
      { id: "papers", title: "Letters and papers", note: "The real pages. Tap to read one large", shape: "book", items: [...PAPERS.filter(([s]) => F.SRC[s]).map(([s, img, t, sub]) => ({ id: img, title: t, sub, art: thumb(img), open: () => KINPAGES.paper(s, img) })), ...ALBUM_PAPERS.filter(([i]) => F.ITEM[i]).map(([i, t, sub]) => ({ id: i, title: t, sub, art: thumb(F.ITEM[i].img), open: () => KINPAGES.view([F.ITEM[i]], 0) }))] },
      { id: "places", title: "Where they lived", shape: "wide", items: PLACES.filter(([i]) => F.ITEM[i]).map(([i, t, pl]) => { const it = F.ITEM[i], who = [...new Set((pl ? F.L.events.filter((e) => e.place === pl).flatMap((e) => e.who) : []).concat(it.ppl || []))].filter((q) => F.known(q)); return { id: i, title: t, sub: who.slice(0, 3).map(F.first).join(", ") + (who.length > 3 ? " and others" : ""), art: thumb(it.img), open: () => KINPAGES.place(t, it, who) }; }) },
      { id: "ask", title: "Still to find out", note: "Someone in the family may know", shape: "square", items: [...F.items.filter((i) => i.who && !F.remote(i)).slice(0, 6).map((i) => ({ id: i.id, title: "Who is this?", sub: i.when, art: thumb(i.img), open: () => KINPAGES.view([i], 0) })), ...ASK.filter(([q]) => F.L.questions.some((x) => x.id === q)).map(([q, t]) => { const x = F.L.questions.find((y) => y.id === q); return { id: q, title: F.first(x.person), sub: "An open question", art: note(q, t), open: () => KINPAGES.person(x.person, "ask") }; })] },
    ];
  }

  function place(scene) {
    PL = PK.place({ scene, now, shelves, desk: { title: "Your household and the family records", note: "The planner, the tree, the sources and the research, each in its own place" } });
    const nav = document.getElementById("kin-workspaces"), main = document.getElementById("app"); if (nav && main && main.previousElementSibling !== nav) main.before(nav); return PL;
  }
  window.KINROOM = { place, visitor, there, near: () => {}, month, openMonth: (at) => KINPAGES.month(at), meetVisitor, VISITORS, words, itemOf, today, planner, ASK, PAPERS, ALBUM_PAPERS, PLACES, DEC, refresh: () => PL && PL.refresh() };
})();
