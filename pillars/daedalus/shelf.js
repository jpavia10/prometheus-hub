/* Daedalus's shelves (21 Dec 2026): what to do when something stops working, what to keep up, and what is in the house. The house is read
   from Hearth's own inventory (prometheus.hearth.assets and .rooms) and never changed; the devices are Daedalus's own (devices.js). */
(function () {
  "use strict";
  const A = window.DAEDALUS, G = window.DAEDALUS_GUIDES || [], U = window.DAEDALUS_UPKEEP; if (!A || !PK.place || !U) return; const S = PK.store("daedalus"), byId = new Map(G.map((g) => [g.id, g]));
  let PL = null, loading = null; A.refresh = () => PL && PL.refresh();
  const load = () => loading || (loading = new Promise((ok, no) => { const s = document.createElement("script"); s.src = "fix.js"; s.onload = () => ok(window.DAEDALUS_FIX); s.onerror = () => { loading = null; s.remove(); no(); }; document.head.append(s); })), use = (f) => load().then(f).catch((e) => { console.error(e); PK.toast("That didn't load. Check the connection and try again."); });
  /* a house with no internet is when these are needed: have them ready before they are */
  const later = window.requestIdleCallback || ((f) => setTimeout(f, 2500)); addEventListener("load", () => later(() => load().catch(() => {})), { once: true });
  A.fix = (id, el, resume) => use((F) => F.open(id, el, resume)); A.keep = (id, el) => use((F) => F.job(id, el));
  const today = () => PK.ink.today(), log = () => { const v = S.get("upkeep", {}); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; }, guide = () => { const k = S.get("guide", null); return k && byId.has(k.id) && k.step > 0 && Date.now() - Date.parse(k.at) < 2 * 864e5 ? k : null; };
  const short = (d) => new Date(d + "T12:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric", ...(d.slice(0, 4) === PK.ink.today().slice(0, 4) ? {} : { year: "numeric" }) }), when = (iso) => short(PK.day(new Date(iso)));
  const read = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return Array.isArray(v) ? v : []; } catch (_) { return []; } };

  function now() {
    const k = guide(), broken = { label: "Something broke", go: () => { const r = document.querySelector('[data-shelf="fix"]'); if (r) r.parentNode.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); } };
    if (k) { const g = byId.get(k.id), run = k.until > Date.now(); return { kicker: run ? "The clock is running" : "Where you left off", title: g.title, sub: g.steps[k.step].h + ".", action: "Go on", go: () => A.fix(k.id, null, true), also: broken }; }
    const j = U.pick(log(), today()); if (j) return { kicker: j.state === "due" ? "It's time again" : "Worth doing today", title: j.title, sub: j.state === "due" ? `Last done ${short(j.last)}. ${j.often} is the advice.` : `${j.often}, about ${j.mins} minutes.`, action: "Show me how", go: () => A.keep(j.id), also: broken };
    const n = U.state(log(), today()).sort((a, b) => a.next.localeCompare(b.next))[0]; return { kicker: "Everything is looked after", title: `Next: ${n.title.charAt(0).toLowerCase() + n.title.slice(1)}`, sub: `On ${short(n.next)}.`, action: "Something broke", go: broken.go };
  }
  const fixItem = (g) => { const f = S.list("fixed").filter((x) => x.id === g.id).slice(-1)[0]; return { id: g.id, title: g.title, sub: f ? `Fixed ${when(f.at)}${f.how ? ": " + f.how.charAt(0).toLowerCase() + f.how.slice(1) : ""}` : g.sub, art: { src: `thumbs/${g.id}.webp` }, open: (b) => A.fix(g.id, b) }; };
  const keepItem = (j) => ({ id: j.id, title: j.title, sub: j.state === "new" ? `${j.often} · ${j.mins} min` : j.state === "due" ? `Last done ${short(j.last)}` : `Done ${short(j.last)} · next ${short(j.next)}`, tag: j.state === "due" ? "Time again" : null, art: { src: `thumbs/up-${j.id}.webp` }, open: (b) => A.keep(j.id, b) });
  /* in your house: his devices, then Hearth's items that plug in, each opening where it is kept */
  function house() {
    const mine = A.devices().filter((d) => !d.retired).map((d) => ({ id: "d-" + d.id, title: d.name, sub: [d.room, [d.make, d.model].filter(Boolean).join(" ")].filter(Boolean).join(" · ") || "Its history", art: { src: "thumbs/device.webp" }, open: () => { location.hash = "#device=" + d.id; } }));
    const rooms = new Map(read("prometheus.hearth.rooms").map((r) => [r && r.id, r && r.name])), have = new Set(A.devices().map((d) => (d.serial || d.name).toLowerCase())), plugs = read("prometheus.hearth.assets").filter((a) => a && a.id && a.name && /^(appliance|electronics|tools|outdoor)$/.test(a.kind || "") && !have.has(String(a.serial || a.name).toLowerCase()));
    const hearth = plugs.slice(0, 24).map((a) => ({ id: "h-" + a.id, title: a.name, sub: [rooms.get(a.room), a.warranty ? (a.warranty >= today() ? `warranty to ${short(a.warranty)}` : "warranty over") : a.model].filter(Boolean).join(" · ") || "In Hearth", art: { src: "thumbs/device.webp" }, open: () => { location.href = "../hearth/#rec=" + encodeURIComponent(`hearth/asset/${encodeURIComponent(a.id)}`); } }));
    const add = [["router", "Write down your router", "Make, model and where it is"], ["phone", "Add the phone in your hand", "So its serial is here if it's lost"], ["other", "Add anything that plugs in", "And find its history by its serial"]].filter(([k], i) => i === 2 || !A.devices().some((d) => d.kind === k)).map(([k, t, s], i) => ({ id: "add" + i, title: t, sub: s, art: { src: k === "router" ? "thumbs/up-router.webp" : k === "phone" ? "thumbs/phonefull.webp" : "thumbs/device.webp" }, open: () => A.addDevice(k) }));
    return [...mine, ...hearth, ...add];
  }
  A.place = (scene) => { PL = PK.place({ scene, now, shelves() {
    const s = U.state(log(), today()), rank = { due: 0, soon: 1, new: 2, fine: 3 }, list = s.map((j, i) => [j, i]).sort((a, b) => rank[a[0].state] - rank[b[0].state] || (a[0].next || "").localeCompare(b[0].next || "") || a[1] - b[1]).map((x) => x[0]), P = (a) => a.map((id) => fixItem(byId.get(id)));
    return [{ id: "fix", title: "What's wrong?", note: "One step at a time", shape: "wide", items: P(["wifi", "charge", "phonefull", "tvsound", "printer", "drops", "slow", "garage"]) }, { id: "safe", title: "Don't leave these", note: "They say when to stop and call", shape: "wide", items: P(["sounding", "chirp", "breaker", "outlet", "power", "wet", "battery"]) },
      { id: "keep", title: "Keep it all running", note: "Small jobs, and when they're due", shape: "wide", items: list.map(keepItem) }, { id: "house", title: "In your house", shape: "wide", items: house() }];
  }, desk: { title: "Your devices", note: "Every repair, update and battery, found again by its serial" } }); return PL; };
  const hash = () => { const m = /^#(fix|keep)=([\w-]+)$/.exec(location.hash); if (!m || (window.DAEDALUS_FIX && DAEDALUS_FIX.on)) return; if (m[1] === "fix") A.fix(m[2], null, true); else A.keep(m[2]); };
  addEventListener("hashchange", hash); addEventListener("load", hash, { once: true });
})();
