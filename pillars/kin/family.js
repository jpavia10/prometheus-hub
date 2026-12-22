/* Kin's family, read once from what is on record (lineage/data.js, album.js, stories.js, kinship.js) and put in plain words for the room,
   the person page and the tree (Claude, 22 Dec 2026). Nothing is added here: DAYS_SAID and SAID each name the record they repeat, and
   proofs/unit/kin-place.test.mjs checks the words against it. window.KINFAM */
(function (root) {
  "use strict";
  const L = root.KIN_LINEAGE; if (!L) return;
  const by = (a) => Object.fromEntries((a || []).map((x) => [x.id, x])), P = by(L.people), PL = by(L.places), SRC = by(L.sources), items = (L.album && L.album.items) || [], ITEM = by(items);
  const K = root.KinKinship ? root.KinKinship.make(L.families, P, L.root) : null, group = (list, ids) => { const o = {}; for (const x of list) for (const id of ids(x) || []) (o[id] = o[id] || []).push(x); return o; };
  const EV = group(L.events, (e) => e.who), PIC = group(items, (i) => i.ppl), STORY = {}; for (const s of L.stories || []) s.chapters.forEach((c, i) => { for (const id of c.people || []) (STORY[id] = STORY[id] || []).push({ s, c, i }); });
  const FACE = {}; for (const m of L.media || []) if (m.face && m.person && !FACE[m.person]) FACE[m.person] = m;
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  /* ---------- plain words ----------
     the records carry the research's own notes (conflict and question numbers, who read what). They stay in the sources and the research
     plan; on a person's page the sentence says only what is known. Doubt is said separately, from the record's own confidence. */
  const SWAP = [[/(\d+)× great-/g, "$1 times great-"], [/ \(H9's record says 2003\)/g, ""], [/ in H9\./g, "."], [/Gemini's reading \(H9\) runs/g, "One reading of the records runs"], [/Gemini rates the whole chain at 97%; Claude at about 60%, because no/g, "No"], [/, by Gemini's reading \(H10\);/g, ";"], [/That fits Gemini's /g, "That fits "], [/ \(1889 to 1985\) of H9,/g, " (1889 to 1985),"], [/, is the next search \(Q42\)/g, " is still to find"], [/,? is Q30\b/g, " is still to find"], [/Gemini traces him to/g, "The records may lead back to"], [/ in the records Gemini read/g, "; the records differ"], [/where H9 places Robert H\. Seconder and /g, ""], [/; this settles H8 and H10's question of whose sister she was/g, ""], [/H9's Robert H\. Seconder was born in 1931\./g, ""], [/ \(records; the link to this tree is compiled\)/g, ""], [/in one compiled tree /g, "in one family tree "], [/comes from compiled trees/g, "comes from other people's family trees"], [/come from compiled trees/g, "come from other people's family trees"], [/is from compiled trees/g, "is from other people's family trees"], [/in the compiled trees/g, "in other people's family trees"], [/if the compiled links hold/g, "if every link holds"], [/In the compiled (?:colonial lines|trees) \(possible, not proven\), /g, "By other people's family trees, not proven: "], [/compiled at General/g, "drawn up at General"], [/A compiled note/g, "A printed note"]];
  const CODE = /\b(?:[CHLQ]\d{1,2}|S-[a-z][\w-]+)\b|Gemini|Muse|Claude's|Claude at|GEM-|compiled|DixieGens/;
  function plain(t) {
    t = String(t || ""); for (const [a, b] of SWAP) t = t.replace(a, b);
    t = t.replace(/ ?\(([^()]*)\)/g, (all, q) => { if (!CODE.test(q)) return q.trim() ? all : ""; const k = q.replace(/: [CHLQ]\d+$/, "").split(/;\s*/).map((p) => p.replace(/(?:,\s*|^)(?:[CHLQ]\d+)(?:, (?:[CHLQ]\d+|resolved))*(?!['\w])/g, "")).filter((p) => p.trim() && !CODE.test(p)); return k.length ? ` (${k.join("; ")})` : ""; });
    return t.split(/(?<=[.!?]["”']?)(?<!\b(?:Mr|Mrs|Ms|Dr|St|Sr|Jr|No|Co|[A-Z])\.) (?=[A-Z"“])/).filter((x) => !CODE.test(x)).join(" ").replace(/ +([,.;:])/g, "$1").trim();
  }

  /* ---------- names, years, what they are to you ---------- */
  const nameOf = (p) => (p.names || []).find((n) => n.given || n.surname) || null;
  const known = (id) => { const p = P[id]; return !!p && !p.ghost && !!nameOf(p); };
  const full = (id) => { const p = P[id], n = p && nameOf(p); return id === L.root && n ? `${n.given} ${n.surname}`.trim() : n ? `${n.given || ""} ${n.surname || ""}`.trim() : (p && p.placeholder) || "Name not known"; };
  /* the name the family uses, where the record gives one */
  const CALLED = { "P-billc": "Bill", "P-marytt": "Mary", "P-charliec": "Charlie", "P-ggm": "Barbara", "P-gp": "Laurie", "P-grace": "Lucretia", "P-francis": "Frank" };
  const first = (id) => CALLED[id] || (known(id) ? (nameOf(P[id]).given || nameOf(P[id]).surname).replace(/^((?:Ms|Mr|Mrs|Dr)\.) /, "").split(" ")[0] : full(id));
  const TIMES = { 3: "great-great-great-" };
  function rel(id, side) {
    if (id === L.root) return "You"; if (!K) return ""; const t = K.rel(id, { side: side !== false }) || "";
    return t.replace(/(\d+)× great-/g, (_, n) => TIMES[n] || `${n} times great-`).replace(/ \((your (?:father|mother)'s side)(?:, (by adoption))?\)$/, (_, s, a) => `, on ${s}${a ? `, ${a}` : ""}`).replace(/ \(by adoption\)$/, ", by adoption");
  }
  /* a year is "about" when the record says so of the year itself; "about 23 September 2026" is sure of its year, "1855 (or 1858)" is not */
  const year = (e) => { const t = e && e.date ? String(e.date.text || "") : "", y = e && e.date ? +String(e.date.sort || "").slice(0, 4) : 0, ys = new Set(t.match(/\b(?:1[6-9]|20)\d\d\b/g) || []); const ab = ys.size > 1 || (/about|c\.|before|after|maybe|lifetime|until|by \d/i.test(t) && !/[A-Z][a-z]{2,8}\.? \d{4}/.test(t)); return y ? { y: ab && ys.size && /^about/i.test(t) ? +[...ys][0] : y, about: ab } : null; };
  /* birth and death: the dated event, or the years the summary itself gives ("1867 to 1965", "born about 1893") */
  function span(id) {
    const p = P[id], ev = EV[id] || [], b = year(ev.find((e) => e.type === "birth")), d = year(ev.find((e) => e.type === "death")), out = [b && [b.y, b.about], d && [d.y, d.about]], t = String((p && p.summary) || "").replace(/ \([^)]*\)/g, ""); let m;
    if ((m = /^(?:"[^"]+", |[A-Z][^.;:]*?[,;] )?([Aa]bout )?(1[6-9]\d\d) to (about |before (?:[A-Z][a-z]+ )?)?(1[6-9]\d\d|20\d\d)\b( or )?/.exec(t))) { out[0] = out[0] || [+m[2], !!m[1]]; out[1] = out[1] || [+m[4], !!(m[3] || m[5])]; }
    if (!out[0] && (m = /\b[Bb]orn (?:in [A-Z][\w ]+? in )?(about |c\. )?(?:on )?(?:\d{1,2} [A-Z][a-z]+ )?(1[6-9]\d\d|20\d\d)\b(?!-| or)/.exec(t))) out[0] = [+m[2], !!m[1]];
    if (!out[1] && (m = /\b[Dd]ied (about |c\. )?(?:on )?(?:\d{1,2} )?(?:[A-Z][a-z]+ )?(1[6-9]\d\d|20\d\d)\b/.exec(t))) out[1] = [+m[2], !!m[1]];
    return { born: out[0] || null, died: p && p.living ? null : out[1] || null, living: !!(p && p.living) };
  }
  const yr = (q) => (q ? (q[1] ? "about " : "") + q[0] : "");
  function years(id) { const s = span(id); if (s.living) return ""; return s.born && s.died ? `${yr(s.born)} to ${yr(s.died)}` : s.born ? `Born ${yr(s.born)}` : s.died ? `Died ${yr(s.died)}` : ""; }

  /* ---------- pictures ---------- */
  const DOCS = "lineage/docs/", remote = (i) => i.src === "S-wave5-gemini" && !!i.drive;
  const pic = (img, base) => ({ thumb: `${base || ""}${DOCS}t/${img}.webp`, full: `${base || ""}${DOCS}${img}.webp` });
  const face = (id, base) => (FACE[id] ? pic(FACE[id].face, base).full : null);
  /* the pictures a person is in: people first, then their stones; the places and maps filed beside them are kept apart */
  function photos(id) { const l = (PIC[id] || []).filter((i) => i.ch !== "places" && !remote(i) && (i.kind === "photo" || i.kind === "stone") && !/^ctx-/.test(i.img)); const m = FACE[id]; if (m && !m.album && !l.some((i) => i.img === m.img)) l.push({ id: m.id, img: m.img, cap: m.caption, when: m.when || (/\babout (\d{4})/.exec(m.caption) || [""])[0], y: m.year || +(/\d{4}/.exec(m.caption) || [0])[0], kind: "photo", ppl: [id], src: m.src }); return l.sort((a, b) => (a.kind === "stone") - (b.kind === "stone") || a.y - b.y); }
  const around = (id) => (PIC[id] || []).filter((i) => !remote(i) && (i.ch === "places" || /^ctx-/.test(i.img)));
  /* the papers: every record with a picture that says something about them, and the album's own papers */
  const NOT_PROOF = new Set(["S-fs-portraits", "S-aerial"]);
  function papers(id) {
    const ids = [...new Set((EV[id] || []).flatMap((e) => e.assert.map((a) => a.src)).concat(((P[id] || {}).names || []).flatMap((n) => n.src || [])))], out = [];
    for (const s of ids.map((i) => SRC[i]).filter((s) => s && s.img && s.img.length && !NOT_PROOF.has(s.id) && s.id !== "S-glenda-photo")) s.img.forEach((img, n) => out.push({ img, title: s.short + (s.img.length > 1 ? ` (${n + 1} of ${s.img.length})` : ""), read: s.read || "", cite: s.cite || "", url: s.url || "", y: s.year || 0, src: s.id }));
    for (const i of PIC[id] || []) if ((i.kind === "doc" || i.kind === "clip") && i.ch !== "places" && !remote(i) && !out.some((o) => o.img === i.img)) out.push({ img: i.img, title: i.cap.split(/[.:]/)[0], read: i.cap, cite: (SRC[i.src] || {}).short || "", url: "", y: i.y, src: i.src });
    return out;
  }
  /* ---------- a life in order ---------- */
  const DID = { birth: "Born", emigration: "Left Europe", immigration: "Arrived in America", declaration: "Asked to become a citizen", draft: "Registered for the draft", enlistment: "Joined the army", service: "In the service", naturalization: "Became a citizen", discharge: "Came out of the army", residence: "Lived here", marriage: "Married", occupation: "At work", death: "Died", burial: "Buried", will: "Made a will", bonus: "Paid the state's war bonus" };
  const SURE = { possible: "Not certain: this comes from family trees other people have put together.", family: "From the family's own memory.", disputed: "The records disagree about this." };
  const life = (id) => (EV[id] || []).slice().sort((a, b) => String(a.date.sort || "9").localeCompare(String(b.date.sort || "9"))).map((e) => ({ e, when: e.date.text, what: (e.type === "service" || e.type === "residence") && e.place && PL[e.place] ? PL[e.place].name.replace(/ \(.*\)$/, "") : e.type === "immigration" && !/New York|Neebish/.test((PL[e.place] || {}).name || "") ? "Arrived" : DID[e.type] || e.type, say: plain(e.conclusion), where: e.place && PL[e.place] ? PL[e.place].name : "", sure: SURE[e.confidence] || "", papers: e.assert.map((a) => SRC[a.src]).filter((s) => s && s.img && s.img.length) }));
  const lived = (id) => { const seen = new Map(); for (const e of life(id)) if (e.e.place && PL[e.e.place] && !seen.has(e.e.place)) seen.set(e.e.place, { place: PL[e.e.place], when: e.when, what: e.e.type === "residence" ? "Lived there" : DID[e.e.type] || "" }); return [...seen.values()]; };
  const openQs = (id) => L.questions.filter((q) => q.person === id).sort((a, b) => a.p - b.p), weighed = (id) => L.conflicts.filter((c) => c.person === id);
  /* ---------- the people they belong to ---------- */
  const uniq = (a) => a.filter((x, i) => P[x] && a.indexOf(x) === i), own = (id) => L.families.find((f) => f.children.includes(id));
  function kin(id) {
    const f = own(id), mine = L.families.filter((x) => x.partners.includes(id)), halves = f ? L.families.filter((x) => x !== f && x.partners.some((q) => f.partners.includes(q))) : [];
    return { parents: uniq(f ? f.partners : []), partners: uniq(mine.flatMap((x) => x.partners.filter((q) => q !== id))).map((q) => ({ id: q, ended: mine.filter((x) => x.partners.includes(q)).every((x) => x.ended), unmarried: mine.filter((x) => x.partners.includes(q)).some((x) => x.unmarried) })), children: uniq(mine.flatMap((x) => x.children)), siblings: uniq((f ? f.children : []).concat(halves.flatMap((x) => x.children)).filter((q) => q !== id)), unsure: f && f.uncertain ? Object.keys(f.uncertain) : [] };
  }

  /* ---------- days of the year ----------
     every birth, marriage, landing and death with a day and a month on record. DAYS_SAID: days written in a person's summary or cut on a stone
     (a: where it is written, q: the words there). */
  const DAYS_SAID = [
    ["P-billc", "born", "1867-05-02", "M-culberson-stone", "Bill, born 2 May 1867"], ["P-marytt", "born", "1873-07-14", "M-culberson-stone", "Mary, 14 July 1873"], ["P-marytt", "died", "1955-02-21", "M-culberson-stone", "to 21 February 1955"],
    ["P-caroline", "born", "1927-06-27", "P-caroline", "born 27 June 1927"], ["P-caroline", "died", "2014-12-31", "P-caroline", "died 31 December 2014"], ["P-mel", "born", "1940-01-31", "P-mel", "Born 31 January 1940"],
    ["P-jamesk", "born", "1936-08-01", "P-jamesk", "born 1 August 1936"], ["P-jamesk", "died", "2020-08-01", "P-jamesk", "died 1 August 2020"], ["P-emaline", "married", "1876-08-20", "P-emaline", "married 20 Aug 1876"],
    ["P-jessea", "married", "1850-01-30", "P-jessea", "on 30 Jan 1850"], ["P-jmgiles", "married", "1847-02-09", "P-jmgiles", "on 9 Feb 1847"],
  ];
  const KIND = { birth: "born", marriage: "married", immigration: "landed", death: "died" }, exact = (e) => /^\D{0,12}\d{1,2} [A-Z][a-z]{2,8}\.? \d{4}/.test(e.date.text) && !/about|\bor\b/i.test(e.date.text) && /^\d{4}-\d\d-\d\d$/.test(e.date.sort);
  const DAYS = L.events.filter((e) => KIND[e.type] && exact(e)).map((e) => ({ who: e.who.slice(), kind: KIND[e.type], date: e.date.sort, sure: e.confidence }))
    .concat(DAYS_SAID.map(([id, kind, date]) => ({ who: [id], kind, date, sure: (P[id] || {}).status })).filter((d) => P[d.who[0]] && !L.events.some((e) => e.who.includes(d.who[0]) && KIND[e.type] === d.kind && exact(e))))
    .map((d) => ({ ...d, md: d.date.slice(5), y: +d.date.slice(0, 4) }));
  const names = (ids) => ids.map((q) => first(q)).join(" and ");
  const daySay = (d, y) => { const n = y - d.y, who = names(d.who), a = `${n} year${n === 1 ? "" : "s"} ago`; return d.kind === "born" ? `${who} was born ${a}, in ${d.y}` : d.kind === "married" ? `${who} married ${a}, in ${d.y}` : d.kind === "landed" ? `${who} landed in America ${a}, in ${d.y}` : `${who} died on this day in ${d.y}, ${a}`; };
  const onDay = (md) => DAYS.filter((d) => d.md === md).sort((a, b) => a.y - b.y);

  /* ---------- one true line about someone: SAID repeats the record named beside it ---------- */
  const SAID = {
    "P-glenda": ["Your grandmother was born in Delano, Tennessee, and grew up in Michigan.", "P-glenda", "Born in Delano, Tennessee in 1946, grew up in Michigan"],
    "P-ada": ["In 1982, at 91 by the family's count, she had her picture taken with her brother Charlie.", "M-ada-at-91", "Ada at 91 with her brother Charlie, 1982."],
    "P-chester": ["Here he is at home in the 1950s with his hat and cane, Ada beside him in her apron.", "M-chester-ada-1950s", "Chester with his cane and hat, Ada in her apron"],
    "P-billc": ["He was born in 1867, and in his nineties he stood for a picture beside a 1959 Ford.", "M-bill-and-joe", "in his nineties) and his son Joe Culberson beside a 1959 Ford"],
    "P-marytt": ["The family called her Tennie. In the 1940s she stood in her garden with her great-grandson Larry in her arms.", "M-mary-with-larry", "Mary Culberson in her garden holding her great-grandson Larry"],
    "P-peterc": ["He rode with the 3rd Tennessee Cavalry, for the Union, and was held prisoner at Cahaba.", "P-peterc", "A Union private in Company F, 3rd Tennessee Cavalry, prisoner at Cahaba"],
    "P-charliec": ["He was the youngest of Bill and Mary's children, born 14 July 1912.", "M-charlie-as-a-baby", "born 14 July 1912), the youngest of Bill and Mary's children"],
    "P-callie": ["Ada's younger sister was born in January 1904 and lived to November 1999.", "M-callie-marker", "3 January 1904 to 11 November 1999"],
    "P-caroline": ["Your grandfather's sister was born 27 June 1927 and married Donald Dembeck.", "P-caroline", "born 27 June 1927, married Donald T. Dembeck"],
    "P-joseph": ["He crossed the Atlantic twice in five years: once to find work, once in the American army.", "termenas", "crossed the Atlantic twice in five years: once to find work, once in the American army"],
  };
  /* today: someone born, married, landed or gone on this date; otherwise the next of those who have both a face and a story */
  const LINEUP = Object.keys(FACE).filter((id) => STORY[id] && SAID[id] && !(P[id] || {}).living);
  function meet(iso) {                                     // of several on one day: a face, then a story, then a happy day, then whoever is nearest to you
    const hit = onDay(iso.slice(5)).filter((d) => d.who.some((q) => P[q] && !P[q].living)), rank = (d) => (d.who.some((q) => FACE[q]) ? 4 : 0) + (d.who.some((q) => STORY[q]) ? 2 : 0) + (d.kind !== "died" ? 1 : 0) - Math.min(...d.who.map((q) => { const b = K && K.blood(q); return b ? (b.g + b.d) / 10 : 1.2; })), d = hit.sort((a, b) => rank(b) - rank(a))[0];
    if (d) { const id = d.who.find((q) => FACE[q]) || d.who.find((q) => STORY[q]) || d.who[0]; return { id, day: d, line: daySay(d, +iso.slice(0, 4)) + "." }; }
    const n = Math.floor(Date.parse(iso + "T12:00:00Z") / 864e5), id = LINEUP[((n % LINEUP.length) + LINEUP.length) % LINEUP.length]; return { id, line: SAID[id][0] };
  }

  root.KINFAM = { plain, CODE, L, P, PL, SRC, ITEM, items, K, root: L.root, EV, STORY, FACE, MONTHS, known, full, first, rel, span, years, pic, face, photos, around, papers, life, lived, openQs, weighed, kin, DAYS, DAYS_SAID, daySay, onDay, SAID, LINEUP, meet, remote, names };
})(typeof window === "undefined" ? globalThis : window);
