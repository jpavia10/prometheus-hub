/* Privacy's eight panes (22 Dec 2026): each pane of glass in the painting is one thing the world can see about you, and this file is the
   only place that decides how fogged it is. The rule is one line: a pane fogs only for what your own record says is done. Nothing
   recorded is "not recorded", never done; something asked for but not confirmed is "asked", never done; a removal whose recheck date has
   passed has to be looked at again before it counts. Pure: it reads what it is given and writes nothing (window.PRIVACY_PANES; the unit
   test runs it in Node). */
(function (root) {
  "use strict";
  /* the ledger's names, by what each company is. A name you add yourself counts with the sellers. */
  const JUNK = ["OptOutPrescreen (credit-bureau prescreen opt-out)", "NAI opt-out"];
  const PEOPLE = ["Whitepages", "BeenVerified", "Spokeo", "PeopleFinders", "TruthFinder", "Intelius", "AnyWho", "Instant Checkmate", "US Search", "MyLife", "FastPeopleSearch", "SearchPeopleFree", "SmartBackgroundChecks", "USA People Search", "FastBackgroundCheck", "CyberBackgroundChecks", "PeopleSearchNow", "USPhoneBook", "Veripages", "CheckPeople", "InfoTracer", "Social Catfish", "SearchQuarry", "Archives.com", "PropertyRecs", "LocateFamily", "Sync.me", "PeopleWhiz", "FreePeopleDirectory", "Pipl", "PimEyes", "FaceCheck.ID", "Clearview AI", "Nuwber", "Cocofinder", "Neighbor.report", "Checksecrets", "USPeopleSearch", "Public Data Check", "Spyfly", "Search Public Records", "Public Information Services", "Private Reports", "PrivateRecords.net", "We Inform (TruthRecord)", "Information.com", "FreePeopleSearch"];
  /* a freeze is placed at each bureau on its own page. Equifax and Experian: the pages in research-r11.js. TransUnion: opened 22 Dec 2026,
     "It's free to create an account and free to add, remove or temporarily lift a freeze." */
  const BUREAUS = [["Equifax", "https://www.equifax.com/personal/credit-report-services/credit-freeze/"], ["Experian", "https://www.experian.com/help/credit-freeze/"], ["TransUnion", "https://www.transunion.com/credit-freeze"]];
  /* the six Google settings that hold the most, by their number in google-settings.js, with what each is in plain words */
  const GOOGLE = [[1, "your searches and app use"], [5, "the places you go"], [7, "what you watch on YouTube"], [10, "ads picked for you"], [14, "apps that can read your account"], [25, "your chats with Gemini"]];
  /* the six phone checks app.js keeps, in short, with where each one is (rows of s24-ref.js, or its maker's own menu names) */
  const PHONE = [["SIM PIN lock enabled (carrier theft protection)", "Put a PIN on the SIM", 25], ["Private DNS set to encrypted resolver (Quad9 / Cloudflare)", "Turn on Private DNS", 12], ["Passkeys enabled on Google, Apple & financial accounts", "Use passkeys where you can", 0], ["Google Find My Device offline network enabled", "Let the phone be found offline", 0], ["Auto Blocker & USB Restricted Mode ON", "Turn on Auto Blocker", 3], ["RCS end-to-end encryption verified in Messages", "Check Messages is encrypted", 0]];

  const PANES = [
    { id: "drop", name: "California’s one request", what: "One form tells every registered data broker to delete you." },
    { id: "phone", name: "Your phone", what: "What a thief, a cable or a stranger’s network could get from it." },
    { id: "credit", name: "Your credit file", what: "While it is open, someone with your details could borrow in your name." },
    { id: "people", name: "Sites that list your address", what: "They can put a name beside an address, a phone number and relatives." },
    { id: "sellers", name: "Companies that sell what they know", what: "They gather facts about people and sell them on." },
    { id: "google", name: "What Google keeps", what: "Searches, places, what you watch, and the ads that follow from them." },
    { id: "accounts", name: "Your logins", what: "Which ones have a second step, and how old each password is." },
    { id: "junk", name: "Card offers and tracking ads", what: "The mail that says you’re pre-approved, and ads that follow you around." },
  ];
  const days = (a, b) => Math.round((new Date(String(b).slice(0, 10) + "T12:00:00") - new Date(String(a).slice(0, 10) + "T12:00:00")) / 864e5);
  const group = (name) => (JUNK.includes(name) ? "junk" : PEOPLE.includes(name) ? "people" : "sellers");
  const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], plain = (d) => `${MONTH[+d.slice(5, 7) - 1]} ${+d.slice(8, 10)}, ${d.slice(0, 4)}`;
  const isDay = (s) => /^\d{4}-\d{2}-\d{2}/.test(String(s || ""));
  /* one broker: done only when it is recorded as removed and its recheck is not yet due */
  function broker(b, today) { if (b.state === "recheck due" || (b.state === "confirmed removed" && isDay(b.recheck) && b.recheck <= today)) return "due"; return b.state === "confirmed removed" ? "done" : b.state === "opt-out sent" ? "asked" : "open"; }

  /* D: { today, drop, brokers, accounts, freezes, phone, google } -> each pane with { total, done, asked, due, f (0..1 of it fogged), said } */
  function read(D) {
    const today = D.today, out = {}, put = (id, v) => { const p = PANES.find((x) => x.id === id), total = v.total || 0, done = Math.min(total, v.done || 0); out[id] = { ...p, asked: 0, due: 0, items: [], ...v, total, done, f: total ? done / total : 0 }; };
    const st = D.drop && D.drop.status; put("drop", { total: 1, done: st === "complete" ? 1 : 0, asked: st === "submitted" || st === "processing" ? 1 : 0, said: st === "complete" ? "Recorded as complete" : st === "processing" ? "Sent, being worked on" : st === "submitted" ? `Sent${isDay(D.drop.submitted) ? " " + plain(D.drop.submitted) : ""}, no answer recorded` : "Not recorded as sent" });
    const F = D.freezes || {}, bs = BUREAUS.map(([name, url]) => ({ name, url, state: F[name] && ["frozen", "thawed", "unfrozen"].includes(F[name].state) ? F[name].state : "unknown", back: F[name] && F[name].due })), fr = bs.filter((b) => b.state === "frozen"), un = bs.filter((b) => b.state === "unknown"), th = bs.filter((b) => b.state === "thawed");
    put("credit", { total: 3, done: fr.length, due: th.length, items: bs, said: fr.length === 3 ? "Recorded as frozen at all three" : [fr.length ? `Recorded as frozen at ${fr.map((b) => b.name).join(" and ")}` : null, th.length ? `Lifted at ${th.map((b) => b.name).join(" and ")}` : null, un.length === 3 ? "Not recorded at any of the three" : un.length ? `${un.map((b) => b.name).join(" and ")} not recorded` : null].filter(Boolean).join(". ") || "Recorded as not frozen" });
    const by = { people: [], sellers: [], junk: [] }; for (const b of D.brokers || []) by[group(b.name)].push({ ...b, is: broker(b, today) });
    for (const k of ["people", "sellers", "junk"]) { const L = by[k], n = (s) => L.filter((b) => b.is === s).length, bits = [n("done") ? `${n("done")} of ${L.length} recorded as gone` : null, n("asked") ? `${n("asked")} asked` : null, n("due") ? `${n("due")} to look at again` : null].filter(Boolean); put(k, { total: L.length, done: n("done"), asked: n("asked"), due: n("due"), items: L, said: bits.join(", ") || "Nothing recorded yet" }); }
    const ph = D.phone || {}, pi = PHONE.map(([key, name, row]) => ({ key, name, row, on: ph[key] === true })), pn = pi.filter((x) => x.on).length; put("phone", { total: 6, done: pn, items: pi, said: pn === 6 ? "All six recorded as on" : pn ? `${pn} of 6 recorded as on` : "Nothing recorded yet" });
    const g = D.google || {}, gi = GOOGLE.map(([n, name]) => ({ n, name, on: isDay(g[n]) })), gn = gi.filter((x) => x.on).length; put("google", { total: 6, done: gn, items: gi, said: gn === 6 ? "All six recorded as set" : gn ? `${gn} of 6 recorded as set` : "Nothing recorded yet" });
    const ac = (D.accounts || []).filter((a) => a.status !== "closed").map((a) => ({ ...a, second: a.tfa === "on", old: isDay(a.rotated) ? days(a.rotated, today) > 365 : null })), an = ac.filter((a) => a.second && a.old === false).length; put("accounts", { total: ac.length, done: an, items: ac, said: !ac.length ? "No logins written down yet" : an === ac.length ? `All ${ac.length === 1 ? "one" : ac.length} recorded with a second step and a password under a year old` : an ? `${an} of ${ac.length} recorded with a second step and a password under a year old` : `${ac.length} written down, none with both a second step and a fresh password` });
    return PANES.map((p) => out[p.id]);
  }
  /* what to do about one pane, or (with no pane) the most useful thing of all of them; null when its record says it is all done */
  function next(P, id, today) {
    const at = (k) => P.find((p) => p.id === k), one = {
      drop: (p) => (p.done ? null : p.asked ? { kind: "drop-wait" } : { kind: "drop" }),
      credit: (p) => { const b = p.items.find((x) => x.state === "thawed") || p.items.find((x) => x.state !== "frozen"); return b ? { kind: "bureau", b } : null; },
      phone: (p) => { const i = p.items.find((x) => !x.on); return i ? { kind: "phone", i } : null; },
      google: (p) => { const i = p.items.find((x) => !x.on); return i ? { kind: "google", i } : null; },
      accounts: (p) => { if (!p.total) return { kind: "login-first" }; const s = p.items.find((a) => !a.second); if (s) return { kind: "login-second", a: s }; const o = p.items.find((a) => a.old !== false); return o ? { kind: "login-old", a: o } : null; },
      brokers: (p) => { const due = p.items.find((b) => b.is === "due"); if (due) return { kind: "again", b: due }; const waited = p.items.find((b) => b.is === "asked" && isDay(b.asked) && days(b.asked, today) >= 14); if (waited) return { kind: "gone", b: waited, days: days(waited.asked, today) }; const open = p.items.find((b) => b.is === "open"); if (open) return { kind: "broker", b: open }; const asked = p.items.find((b) => b.is === "asked"); return asked ? { kind: "gone", b: asked, days: isDay(asked.asked) ? days(asked.asked, today) : null } : null; },
    };
    const of = (k) => { const p = at(k), r = p && (one[k] || one.brokers)(p); return r ? { ...r, pane: p } : null; };
    if (id) return of(id);
    for (const k of ["people", "sellers", "junk"]) { const r = of(k); if (r && r.kind === "again") return r; }
    const th = at("credit").items.find((b) => b.state === "thawed"); if (th) return { kind: "bureau", b: th, pane: at("credit") };
    for (const k of ["drop", "credit", "people", "phone", "google", "junk", "sellers", "accounts"]) { const r = of(k); if (r && r.kind !== "drop-wait") return r; }
    return of("drop");
  }
  root.PRIVACY_PANES = { PANES, BUREAUS, GOOGLE, PHONE, PEOPLE, JUNK, group, read, next, days };
})(typeof window !== "undefined" ? window : globalThis);
