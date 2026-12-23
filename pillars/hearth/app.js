/* Hephaestus Hearth v2 (owner, 2026-11-25: "I want the hearth pillar to track each room. The renovations completion and value of assets
   in each room also. Appliances and furniture for example. It currently shows the deck stuff first but id like you to start from scratch
   and redesign it so its a home management with renovation details like the deck to supplement").
   The house, floor by floor, as the owner described it: Ground (garage, crawlspace, mudroom), First (large deck, foyer and hallway, laundry,
   office, studio, guest bedroom, guest bathroom), Second (large deck, living room, kitchen, Violet's room, master bedroom, Violet's bathroom,
   master bathroom, master bedroom's small deck), Top (the unfinished attic). Tabs: House (the cross-section, every room's renovation
   progress and contents value, the room you tap), Renovations (every project by room with its tasks; the deck job book under it as the
   supplement: stages, materials, field requests, specs, permit and research), Inventory (appliances, furniture and everything else, by room,
   with what each cost and is worth, warranties), Upkeep (seasonal maintenance and the cited code checklists).
   Shares on this device: "prometheus.hearth.summary" (contents value, items, renovation progress) for Midas's net worth and Aegis's coverage.
   Keeps window.HEARTH = { DECK, data, ... } for stage.js and the cross-pillar links (kit/links.js). */
(function () {
  "use strict";
  const { $, h, day, toast, store, download, pickFile, tabs, field, G } = PK;
  const S = store("hearth"), app = $("#app"), CHECKS = window.HEARTH_CHECKS || [], CATS = window.HEARTH_CATEGORIES || [];

  // House / gable blueprint constellation behind Hearth
  field({
    count: 900,
    at: [0.74, 0.38],
    scale: 0.28,
    glyph: (n) => [
      ...G.poly(Math.round(n * 0.45), [[-0.55, 0.4], [-0.55, -0.05], [0, -0.52], [0.55, -0.05], [0.55, 0.4], [-0.55, 0.4]]),
      ...G.poly(Math.round(n * 0.35), [[-0.85, 0.4], [-0.55, 0.4], [-0.55, 0.1], [-0.85, 0.1], [-0.85, 0.4]]),
      ...G.line(Math.round(n * 0.2), -0.2, 0.4, -0.2, 0.05),
    ],
  });

  const DECK = {
    key: "hearth.deck.stages.v1",
    widthFt: 23,
    depthFt: 10,
    courses: 21,
    stages: [
      { id: "paint-left", name: "Paint left side: soffits, roof fascia, window trim, wall" },
      { id: "joists-orange", name: "Sand, prime and paint the exposed joists (orange zone, right of door, near house)" },
      { id: "flashing-right", name: "Replace flashing over the installed board and wall: simple L, trim over it; trim, prime/paint, caulk, install" },
      { id: "flashing-left", name: "Mirror the flashing and trim sequence on the left" },
      { id: "demo-repair", name: "Demo the boards near the house; repair joists: wood filler, butyl joist tape, primer" },
      { id: "first-board", name: "Install the first 11-ft board on the left (on the ledger, sliding under siding and door)" },
      { id: "courses", name: "Lay the remaining courses: 21 total, 2x6x12 staggered butt joints (12+11 / 5+12+6), every joint on framing" },
      { id: "railing", name: "Railing: 4x6 posts, 29-inch 2x4 balusters, cap rails; 2x8 bottom rail already in on the right" },
    ],
  };

  // Seed data transcribed directly from Drive Renovation Tracker JSONs (never invented numbers/prices; costs start null)
  const SEED_ROOMS = [
    { id: "deck2f", name: "2nd-Floor Deck", type: "outdoor", floor: 2, w: 23, l: 10, phase: 1, status: "in-progress", notes: "21 courses 2x6x12 staggered (12+11 / 5+12+6), 29\" 2x4 balusters, 4x6 posts P1/P5 + 2 equidistant, orange joist zone right of door." },
    { id: "garage", name: "Garage", type: "garage", floor: 1, w: null, l: null, phase: 2, status: "not-started", notes: "Front siding, flashing, and trim repair; measure trim lengths before Phase 2 gate." },
    { id: "deck1f", name: "1st-Floor Deck", type: "outdoor", floor: 1, w: null, l: null, phase: 4, status: "not-started", notes: "Full railing replacement (4x6 posts + 29\" 2x4 balusters + cap rails); left-side stairs clear of outward door." },
    { id: "master-bed", name: "Master Bedroom", type: "bedrooms", floor: 2, w: null, l: null, phase: 5, status: "not-started", notes: "Placeholder side deck off master bedroom." },
    { id: "violets-bath", name: "Violet's Bathroom", type: "bathrooms", floor: 2, w: null, l: null, phase: null, status: "unscheduled", notes: "" },
    { id: "master-bath", name: "Master Bathroom", type: "bathrooms", floor: 2, w: null, l: null, phase: null, status: "unscheduled", notes: "" },
    { id: "kitchen", name: "Kitchen", type: "kitchen", floor: 1, w: null, l: null, phase: null, status: "unscheduled", notes: "" },
    { id: "laundry", name: "Laundry Room", type: "laundry", floor: 1, w: null, l: null, phase: null, status: "unscheduled", notes: "" },
    { id: "mudroom", name: "Mudroom", type: "living areas", floor: 1, w: null, l: null, phase: null, status: "unscheduled", notes: "" },
    { id: "studio", name: "Studio", type: "living areas", floor: 1, w: null, l: null, phase: null, status: "unscheduled", notes: "" },
    { id: "living", name: "Living Areas", type: "living areas", floor: 1, w: null, l: null, phase: null, status: "unscheduled", notes: "" },
  ];

  const SEED_PHASES = [
    { id: 1, title: "Phase 1 · 2nd-Floor Deck Refurbish", room: "deck2f", status: "in-progress", summary: "Paint left soffit/trim -> exposed orange joist prep -> L-flashing & 1x4 trim -> demo & butyl tape -> 21 deck courses -> 4x6 posts & 29\" balusters." },
    { id: 2, title: "Phase 2 · Garage Front Siding / Flashing / Trim", room: "garage", status: "not-started", summary: "Inspect front sheathing/flashing, remove damaged trim, flash/seal, prime & paint matching 1x4 trim." },
    { id: 3, title: "Phase 3 · Support Beams, Footings & Stairs", room: "deck1f", status: "not-started", summary: "Mark footing pads clear of outward-swinging 1st-floor door, pour concrete piers w/ rebar, set 4x4/6x6 posts & stringers." },
    { id: 4, title: "Phase 4 · 1st-Floor Deck Railing & Stair Integration", room: "deck1f", status: "not-started", summary: "Rebuild perimeter 4x6 posts, 29\" 2x4 balusters & cap rails; detach/relocate left stair stringer clearance." },
    { id: 5, title: "Phase 5 · Master-Bedroom Side Deck (Placeholder)", room: "master-bed", status: "not-started", summary: "Design & structural scoping once Phases 1–4 clear." },
  ];

  const SEED_MATERIALS = [
    { id: "decking-2x6x12", name: "2x6x12 Deck Boards", phase: 1, category: "lumber", unit: "board", qty: 42, unitCost: null, status: "planned" },
    { id: "trim-1x4", name: "1x4 Exterior Trim Boards", phase: 1, category: "lumber", unit: "board", qty: null, unitCost: null, status: "planned" },
    { id: "flashing-l", name: "Simple L-Flashing", phase: 1, category: "flashing", unit: "ft", qty: 24, unitCost: null, status: "planned" },
    { id: "joist-tape", name: "Butyl Joist Tape", phase: 1, category: "sealant", unit: "roll", qty: null, unitCost: null, status: "planned" },
    { id: "post-4x6", name: "4x6 Railing Posts (P1–P5)", phase: 1, category: "lumber", unit: "post", qty: 4, unitCost: null, status: "planned" },
    { id: "post-4x4", name: "4x4 Stair / Beam Posts", phase: 3, category: "lumber", unit: "post", qty: null, unitCost: null, status: "planned" },
    { id: "concrete", name: "Footing Concrete Mix (80 lb)", phase: 3, category: "concrete", unit: "bag", qty: null, unitCost: null, status: "planned" },
    { id: "rebar", name: "Footing Rebar #4", phase: 3, category: "concrete", unit: "stick", qty: null, unitCost: null, status: "planned" },
    { id: "screws-ext", name: "Exterior Coated Deck Screws", phase: 1, category: "fasteners", unit: "box", qty: null, unitCost: null, status: "planned" },
    { id: "wood-filler", name: "Exterior Wood Filler", phase: 1, category: "sealant", unit: "tub", qty: null, unitCost: null, status: "planned" },
    { id: "primer", name: "Exterior Oil / Bonding Primer", phase: 1, category: "finish", unit: "gallon", qty: null, unitCost: null, status: "planned" },
    { id: "paint", name: "Exterior Trim & Soffit Paint", phase: 1, category: "finish", unit: "gallon", qty: null, unitCost: null, status: "planned" },
    { id: "caulk", name: "Polyurethane Exterior Caulk", phase: 1, category: "sealant", unit: "tube", qty: null, unitCost: null, status: "planned" },
  ];

  const SEED_REQUESTS = [
    { id: "req-01", phase: 1, room: "deck2f", title: "Verify actual joist count and datum on 2nd-floor deck", logged: "2026-09-25", status: "open", answer: "" },
    { id: "req-02", phase: 1, room: "deck2f", title: "Measure actual railing lengths between posts (2nd-floor deck)", logged: "2026-09-25", status: "open", answer: "" },
    { id: "req-03", phase: 1, room: "deck2f", title: "Verify guard height in field (2nd-floor deck)", logged: "2026-09-25", status: "open", answer: "" },
    { id: "req-04", phase: 2, room: "garage", title: "Measure garage trim board lengths (front siding/flashing/trim repair)", logged: "2026-09-25", status: "open", answer: "" },
    { id: "req-05", phase: 3, room: "", title: "Locate and mark stair footing locations (Phase 3)", logged: "2026-09-25", status: "open", answer: "" },
  ];

  // Seasonal home maintenance deadlines. The place is whatever this device is used for.
  /* Upkeep recurs (review, 2 Dec): ticking a task logs the day it was done and moves it to its next date by its cadence
     (quarterly 3 months, semi-annual 6, otherwise a year), past today; the last 20 completions stay in its history. */
  const cadenceMonths = (c) => (/quarter/i.test(c || "") ? 3 : /semi/i.test(c || "") ? 6 : 12);
  const addMonths = (iso, n) => { const d = new Date(iso + "T12:00:00"); d.setMonth(d.getMonth() + n); return d.toISOString().slice(0, 10); };
  function rollMaint(m, doneOn) {
    const n = cadenceMonths(m.cadence); let next = addMonths(m.date, n);
    while (next <= doneOn) next = addMonths(next, n);
    return { ...m, done: false, last: doneOn, history: [...(m.history || []), { due: m.date, done: doneOn }].slice(-20), date: next };
  }
  const SEASONAL_MAINT = [
    { id: "fp-pine", title: "Roof, gutter, and defensible-space clear", date: "2026-05-15", cadence: "Annual spring" },
    { id: "fp-deck-seal", title: "Deck UV seal & flashing caulk inspection", date: "2026-08-20", cadence: "Annual summer" },
    { id: "fp-hvac", title: "HVAC furnace filter & heat-pump check", date: "2026-10-01", cadence: "Quarterly / pre-winter" },
    { id: "fp-freeze", title: "Exterior hose bibbs and crawlspace pipe freeze wrap", date: "2026-11-01", cadence: "Annual pre-frost" },
    { id: "fp-co", title: "Smoke & CO detector battery swap", date: "2026-11-02", cadence: "Semi-annual DST" },
    { id: "fp-snow", title: "Snow-load overhang & garage apron seal check", date: "2026-12-10", cadence: "Annual winter" },
  ];

  if (!S.get("seeded.v2")) {
    if (!S.list("rooms").length) S.set("rooms", SEED_ROOMS);
    if (!S.list("materials").length) S.set("materials", SEED_MATERIALS);
    if (!S.list("requests").length) S.set("requests", SEED_REQUESTS);
    if (!S.get("phases")) S.set("phases", SEED_PHASES);
    if (!S.get("maint")) S.set("maint", SEASONAL_MAINT);
    S.set("seeded.v2", true);
  }

  /* ---- the house (v2) ---- */
  const FLOORS = [
    { n: 3, id: "top", name: "Top", sub: "unfinished attic" },
    { n: 2, id: "second", name: "Second floor", sub: "living, kitchen, bedrooms" },
    { n: 1, id: "first", name: "First floor", sub: "entry, office, studio, guest" },
    { n: 0, id: "ground", name: "Ground level", sub: "garage, crawlspace, mudroom" },
  ];
  const HOUSE = [
    ["attic", "Attic", 3, "storage", "Unfinished"],
    ["deck2", "Large deck", 2, "outdoor", "23 × 10 ft, off the living room"], ["living", "Living room", 2, "living areas"], ["kitchen", "Kitchen", 2, "kitchen"],
    ["violet-room", "Violet's room", 2, "bedrooms"], ["master-bed", "Master bedroom", 2, "bedrooms"], ["violet-bath", "Violet's bathroom", 2, "bathrooms"],
    ["master-bath", "Master bathroom", 2, "bathrooms"], ["master-deck", "Master bedroom deck", 2, "outdoor", "small"],
    ["deck1", "Large deck", 1, "outdoor"], ["foyer", "Foyer and hallway", 1, "living areas"], ["laundry", "Laundry room", 1, "laundry"], ["office", "Office", 1, "living areas"],
    ["studio", "Studio", 1, "living areas"], ["guest-bed", "Guest bedroom", 1, "bedrooms"], ["guest-bath", "Guest bathroom", 1, "bathrooms"],
    ["garage", "Garage", 0, "garage"], ["crawlspace", "Crawlspace", 0, "house systems"], ["mudroom", "Mudroom", 0, "living areas"],
  ].map(([id, name, floor, type, note]) => ({ id, name, floor, type, notes: note || "", w: null, l: null }));
  const OLD_ID = { deck2f: "deck2", deck1f: "deck1", "violets-bath": "violet-bath" };
  if (!S.get("seeded.v3")) {
    const map = (id) => OLD_ID[id] || id;
    const old = S.list("rooms"), byId = new Map(old.map((r) => [map(r.id), r]));
    const rooms = HOUSE.map((r) => { const o = byId.get(r.id) || {}; return { ...r, w: o.w ?? r.w, l: o.l ?? r.l, notes: [r.notes, o.notes && o.notes !== r.notes ? o.notes : ""].filter(Boolean).join(" · ") }; });
    for (const o of old) if (!HOUSE.some((r) => r.id === map(o.id)) && !["living"].includes(o.id)) rooms.push({ ...o, id: map(o.id), floor: o.floor ?? 1 });   // rooms he added himself stay
    S.set("rooms", rooms);
    const phases = S.get("phases", SEED_PHASES).map((p) => ({ ...p, room: p.id === 5 ? "master-deck" : map(p.room) }));
    S.set("phases", phases);
    for (const k of ["requests", "assets", "projects"]) S.set(k, S.list(k).map((x) => ({ ...x, room: map(x.room) })));
    S.set("seeded.v3", true);
    try { localStorage.removeItem("prometheus.tab." + location.pathname); } catch (_) { /* the House tab opens first */ }
  }
  const roomList = () => S.list("rooms");
  const floorOf = (r) => FLOORS.find((f) => f.n === +r.floor) || FLOORS[2];
  /* Three values per item (HEARTH_PLAN step 3, 2 Dec 2026): paid (the price paid), value (what it would cost to replace: the
     insurance number, the field "Worth now" always meant) and market (what it would sell for). An unknown value stays unknown:
     the price paid is never counted as what an item is worth; items without a value are counted as "no value yet". */
  const known = (v) => v !== "" && v != null && Number.isFinite(+v);
  const assetValue = (a) => (known(a.value) ? +a.value : 0);
  const valueTotals = (list) => ({
    replace: list.reduce((s, a) => s + (known(a.value) ? +a.value : 0), 0), paid: list.reduce((s, a) => s + (known(a.paid) ? +a.paid : 0), 0),
    market: list.reduce((s, a) => s + (known(a.market) ? +a.market : 0), 0), unvalued: list.filter((a) => !known(a.value)).length,
    noPapers: list.filter((a) => !(a.receipt || "").trim()).length,
  });
  /** A project's progress, 0..100: the deck's stages for the deck refurbish, its own tasks otherwise, else its status. */
  const progressFull = (p) => {
    const deck = +p.id === 1 ? (() => { const st = deckState(); return { done: DECK.stages.filter((x) => (st[x.id] || {}).done).length, total: DECK.stages.length }; })() : null;
    return window.HEARTH_PROGRESS.progress(p, deck);
  };
  function progressOf(p) { return progressFull(p).pct; }
  /** Everything Hearth knows about one room. */
  function roomFacts(id) {
    const projects = S.get("phases", SEED_PHASES).filter((p) => p.room === id);
    const assets = S.list("assets").filter((a) => a.room === id);
    const pct = projects.length ? Math.round(projects.reduce((s, p) => s + progressOf(p), 0) / projects.length) : null;
    return { projects, assets, pct, value: assets.reduce((s, a) => s + assetValue(a), 0), open: projects.reduce((s, p) => s + (+p.id === 1 ? DECK.stages.filter((x) => !(deckState()[x.id] || {}).done).length : (p.tasks || []).filter((x) => !x.done).length), 0) };
  }
  function houseFacts() {
    const rooms = roomList(), phases = S.get("phases", SEED_PHASES), assets = S.list("assets");
    const pct = phases.length ? Math.round(phases.reduce((s, p) => s + progressOf(p), 0) / phases.length) : 0;
    const value = assets.reduce((s, a) => s + assetValue(a), 0);
    const open = rooms.reduce((s, r) => s + roomFacts(r.id).open, 0);
    const soon = assets.filter((a) => a.warranty).map((a) => ({ name: a.name, until: a.warranty })).filter((w) => w.until >= day()).sort((a, b) => a.until.localeCompare(b.until)).slice(0, 3);
    return { rooms: rooms.length, roomsWithItems: new Set(assets.map((a) => a.room)).size, items: assets.length, value, pct, open, projects: phases.length, soon };
  }
  function publishSummary() {
    const f = houseFacts();
    const T = valueTotals(S.list("assets"));   // contentsValue: replacement cost of the items that have one, nothing guessed
    try { localStorage.setItem("prometheus.hearth.summary", JSON.stringify({ v: 1, at: new Date().toISOString(), contentsValue: Math.round(f.value * 100) / 100,
      contentsPaid: Math.round(T.paid * 100) / 100, contentsMarket: Math.round(T.market * 100) / 100, itemsNoValue: T.unvalued, itemsNoPapers: T.noPapers, items: f.items, rooms: f.roomsWithItems, roomsTotal: f.rooms, renoPct: f.pct, openTasks: f.open, warranties: f.soon })); } catch (_) { /* storage optional */ }
  }

  const deckState = () => { try { return JSON.parse(localStorage.getItem(DECK.key) || "{}"); } catch (_) { return {}; } };
  const saveDeck = (s) => {
    try {
      localStorage.setItem(DECK.key, JSON.stringify(s));
      window.dispatchEvent(new CustomEvent("pk:store", { detail: { pillar: "hearth", k: "deck" } }));
    } catch (_) { toast("Browser could not save deck state."); }
  };
  const publishDeck = (s, st) => {
    if (window.PB && st.date) PB.deadlines.publish({ title: "Deck: " + s.name, date: st.date, source: "hearth-deck", kind: "project", ref: s.id, done: !!st.done });
  };

  function argusPhotoCountForHearth() {
    try {
      const meta = JSON.parse(localStorage.getItem("prometheus.argus.idbMeta") || "null");
      if (meta && Array.isArray(meta.items)) {
        return meta.items.filter((p) => String(p.pillar || "").toLowerCase() === "hearth" || String(p.tag || "").toLowerCase().includes("deck") || String(p.note || "").toLowerCase().includes("hearth")).length;
      }
    } catch (_) { /* ignore */ }
    return 0;
  }

  function phaseGateStatus(phaseNum) {
    const reqs = S.list("requests").filter((r) => +r.phase === +phaseNum);
    const openReqs = reqs.filter((r) => r.status !== "resolved");
    const mats = S.list("materials").filter((m) => +m.phase === +phaseNum);
    const unpriced = mats.filter((m) => m.unitCost == null || m.qty == null);
    const linked = window.PLinks && window.PRec ? PLinks.about(hRef("phase", phaseNum)).filter((x) => x.peer && x.peer.found && x.peer.pillar === "argus").length : 0;
    const photos = argusPhotoCountForHearth() + linked + (S.get("photosConfirmed." + phaseNum) ? 1 : 0);
    const missing = [];
    if (openReqs.length) missing.push(`${openReqs.length} field req`);
    if (photos <= 0) missing.push("before photos");
    if (unpriced.length) missing.push(`${unpriced.length} BOM prices`);
    return { ready: missing.length === 0, missing, openReqs: openReqs.length, unpriced: unpriced.length, photos };
  }

  const ROOM_TYPES = ["kitchen", "bathrooms", "bedrooms", "living areas", "laundry", "garage", "basement", "outdoor", "house systems", "whole house"];
  const usd = (n) => "$" + Math.round(n).toLocaleString("en-US");
  const MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* Workflow B, renovation to documented asset (docs/architecture/RECORDS.md section 6). Hearth owns the renovation and what it
     installs; documents live in Records, photos in Argus, cover in Aegis, reminders reach Kairos through the deadline bus. Hearth
     hands over (PK.handTo) and the owning pillar links its new record back; Hearth only reads the links. Before 10 Dec 2026 this
     button wrote a placeholder document straight into Records and matched existing ones by title; it now asks Records. */
  const enc = encodeURIComponent;
  const hRef = (c, id) => (window.PRec ? PRec.ref("hearth", c, id) : `hearth/${c}/${enc(id)}`);
  const backTo = (ref) => "../hearth/#rec=" + enc(ref);
  const handOver = (pillar, command, payload, page) => { if (!PK.handTo || !PK.handTo(pillar, command, payload, page)) toast(PK.handTo && PK.handTo.busy ? `A hand-off to ${PK.handTo.busy} is still waiting: open it there first` : "This browser will not hand it over"); };
  const fileInRecords = (ref, title, category, notes) => handOver("records", "add-doc", { fields: { title, category: category || "home", date: day(), notes: notes || "" }, link: { from: ref, kind: "documented-by", label: title }, back: backTo(ref) }, "../records/");
  const photosInArgus = (ref, caption, role, group) => handOver("argus", "add-photos", { fields: { pillar: "Hearth", role: role || "single", pairId: group || "", caption }, link: { to: ref, kind: "shows", label: caption }, back: backTo(ref) }, "../argus/");
  const coverInAegis = (ref, title) => handOver("aegis", "link-coverage", { link: { to: ref, kind: "covers", label: title }, back: backTo(ref) }, "../aegis/");
  /* What is linked to a record, by where it lives: documents (Records), photos (Argus), cover (Aegis), the valley run
     (Quartermaster), and for an installed item the renovation it came from. Read live; nothing is copied. */
  function trail(ref) {
    const xs = window.PLinks && window.PRec ? PLinks.about(ref) : [];
    const pick = (fn) => xs.filter((x) => x.peer && x.peer.found && fn(x));
    return { docs: pick((x) => x.peer.pillar === "records"), photos: pick((x) => x.peer.pillar === "argus"), cover: pick((x) => x.peer.pillar === "aegis"),
      runs: pick((x) => x.peer.pillar === "quartermaster"), from: pick((x) => x.kind === "built-in" && x.outbound), made: pick((x) => x.kind === "built-in" && !x.outbound) };
  }
  const peerLink = (x, text) => h("a", { href: x.peer.pillar === "hearth" ? `#rec=${enc(x.peer.ref)}` : `../${x.peer.pillar}/#rec=${enc(x.peer.ref)}` }, text || x.peer.title);
  function trailLine(t) {
    const bits = [];
    if (t.from.length) bits.push(["From ", peerLink(t.from[0], t.from[0].peer.title.replace(/^Phase \d+ · /, ""))]);
    if (t.made.length) bits.push(["Installed: ", ...t.made.flatMap((x, i) => [i ? ", " : "", peerLink(x)])]);
    if (t.docs.length) bits.push([t.docs.length === 1 ? "Document: " : `${t.docs.length} documents: `, ...t.docs.slice(0, 2).flatMap((x, i) => [i ? ", " : "", peerLink(x, `${x.peer.title} (${x.peer.status})`)])]);
    if (t.photos.length) bits.push([peerLink(t.photos[0], `${t.photos.length} photo${t.photos.length === 1 ? "" : "s"} in Argus`)]);
    if (t.cover.length) bits.push(["Covered by ", peerLink(t.cover[0])]);
    if (t.runs.length) bits.push([peerLink(t.runs[0], t.runs[0].peer.status === "done" ? "bought on a valley run" : "on the valley run")]);
    return bits.length ? h("div.stat-s.h-trail", null, ...bits.flatMap((b, i) => [i ? " · " : "", ...b])) : null;
  }
  /* An item's own upkeep, as the owner sets it (what and how often); its next date goes to Kairos and the hub. */
  function publishUpkeep(x, reopen) {
    if (!window.PB || !x.upkeep || !x.upkeep.next) return;
    PB.deadlines.publish({ title: `${x.name}: ${x.upkeep.task}`, date: x.upkeep.next, source: "hearth", kind: "maintenance", ref: hRef("asset", x.id), ...(reopen ? { done: false } : {}) });
  }
  function setUpkeep(x) {
    const task = prompt(`What does ${x.name} need doing (reseal, clean, service, inspect)?`, (x.upkeep && x.upkeep.task) || ""); if (task === null || !task.trim()) return;
    const ev = prompt("Every how many months?", String((x.upkeep && x.upkeep.every) || 12)); if (ev === null) return;
    const every = Math.max(1, Math.round(+ev) || 12), base = (x.upkeep && x.upkeep.last) || x.purchased || day();
    const upkeep = { task: task.trim(), every, next: addMonths(base, every), ...(x.upkeep && x.upkeep.last ? { last: x.upkeep.last } : {}) };
    S.update("assets", x.id, { upkeep }); publishUpkeep({ ...x, upkeep }, true); toast(`${x.name}: ${upkeep.task}, next ${upkeep.next}`); paint();
  }
  function upkeepLine(x) {
    const u = x.upkeep; if (!u || !u.every) return null;
    return h("div.stat-s.h-upkeep", null, `Upkeep: ${u.task}, every ${u.every} mo · next ${u.next} `, h("button.btn.quiet.small", { type: "button", "data-action": "upkeep-done", onclick: () => {
      const next = addMonths(day(), u.every), nu = { ...u, next, last: day() }; S.update("assets", x.id, { upkeep: nu }); publishUpkeep({ ...x, upkeep: nu }, true); toast(`Done. Next ${next}`); paint(); } }, "Done today"));
  }
  /* A finished renovation: record what it installed as an item, linked to the project (structural). */
  function recordInstalled(p) {
    const f = $("#h-asset"); if (!f) return;
    f.reset(); f.dataset.phase = String(p.id);
    if (f.elements.room) f.elements.room.value = p.room || ""; if (f.elements.kind) f.elements.kind.value = "fixture"; if (f.elements.purchased) f.elements.purchased.value = day();
    if (f.elements.category) f.elements.category.value = "other"; /* Muse phone walk F10: not the first appliance (refrigerator) for decking or a fixture */
    let note = $("#h-asset-from"); if (!note) { note = h("p.stat-s", { id: "h-asset-from" }); f.prepend(note); }
    note.textContent = `What did ${p.title.replace(/^Phase \d+ · /, "")} install? It stays linked to the project.`;
    if (PK.reveal) PK.reveal(f); try { f.elements.name.focus(); } catch (_) {}
  }


  let inspectedRoomId = null;
  /* The house's photographs (Gemini's walkthrough stills, the 2024 baseline and 2025-26 progress; merged 2 Dec 2026): listed in
     data/house-config.json with the room each shows, kept in media/stills/; each room's page shows its own, the House tab all of them,
     and a tap opens one full size. The same file names the photos still wanted (missingPhotos). */
  let PHOTOS = [], WANTED = [], photoEra = "all", photoAll = false, invAll = false, roomAll = null;
  const ERAS = [["all", "All"], ["2024-baseline", "2024, as bought"], ["2025-26-progress", "2025-26 progress"]];
  (typeof fetch === "function" ? fetch("./data/house-config.json").then((r) => (r.ok ? r.json() : null)).catch(() => null) : Promise.resolve(null)).then((c) => {
    if (!c) return;
    /* each photo has a light copy (media/thumbs, 640 px wide) for the shelves, the cards and the window glass; the full one opens on a tap */
    PHOTOS = (Array.isArray(c.photos) ? c.photos : []).filter((p) => p && p.src && p.id).map((p) => (/\/media\/stills\/[^/]+\.jpg$/.test(p.src) && !p.thumb ? { ...p, thumb: p.src.replace("/media/stills/", "/media/thumbs/") } : p));
    WANTED = Array.isArray(c.missingPhotos) ? c.missingPhotos : [];
    paintPhotos();
    if (inspectedRoomId) paintInspector(true);
    window.dispatchEvent(new Event("hearth:photos"));
  });
  let lb = null;
  function openPhoto(p) {
    if (!lb) {
      lb = h("dialog.h-lb", { "aria-label": "Photo" },
        h("img", { alt: "" }), h("p.h-lb-cap"), h("button.btn.quiet.small.h-lb-x", { type: "button", onclick: () => lb.close() }, "Close"));
      lb.addEventListener("click", (e) => { if (e.target === lb) lb.close(); });
      document.body.append(lb);
    }
    const rm = roomList().find((r) => r.id === p.roomId);
    lb.querySelector("img").src = p.src; lb.querySelector("img").alt = p.caption || "";
    lb.querySelector(".h-lb-cap").textContent = [p.caption, rm ? rm.name : "", p.date].filter(Boolean).join(" · ");
    if (lb.showModal) lb.showModal(); else lb.setAttribute("open", "");
  }
  const photoTile = (p, withRoom) => {
    const rm = withRoom && roomList().find((r) => r.id === p.roomId);
    return h("button.h-photo", { type: "button", onclick: () => openPhoto(p), title: p.caption || "" },
      h("img", { src: p.thumb || p.src, alt: p.caption || "", loading: "lazy", decoding: "async" }),
      h("span", null, withRoom ? [rm ? rm.name : "", p.date ? p.date.slice(0, 7) : ""].filter(Boolean).join(" · ") : (p.caption || "")));
  };
  function paintPhotos() {
    const box = $("#h-photos"); if (!box) return;
    if (!PHOTOS.length) { box.hidden = true; return; }
    box.hidden = false;
    const shown = PHOTOS.filter((p) => photoEra === "all" || p.era === photoEra);
    box.replaceChildren(
      h("h2", null, "Photos of the house"),
      h("p.sub", null, `${PHOTOS.length} stills from the walkthrough videos: the house as bought (2024) and the work since. Tap one to see it full size.`),
      h("div.row-actions", null, ...ERAS.map(([k, label]) => h("button.btn.quiet.small" + (photoEra === k ? ".on" : ""), { type: "button", "aria-pressed": String(photoEra === k), onclick: () => { photoEra = k; paintPhotos(); } }, label))),
      h("div.h-photos", null, ...shown.slice(0, photoAll ? shown.length : 6).map((p) => photoTile(p, true))),
      !photoAll && shown.length > 6 ? h("button.btn.quiet.small", { type: "button", onclick: () => { photoAll = true; paintPhotos(); } }, `Show all ${shown.length} photos`) : null,
      WANTED.length ? h("details.h-wanted", null, h("summary", null, `Photos still wanted (${WANTED.length})`),
        h("ul", null, ...WANTED.map((w) => { const rm = roomList().find((r) => r.id === w.roomId); return h("li", null, h("b", null, rm ? rm.name : w.roomId), ": ", w.need); }))) : null);
  }
  const SHORT = { "Violet's room": "Violet", "Master bedroom": "Master", "Violet's bathroom": "V. bath", "Master bathroom": "M. bath", "Master bedroom deck": "M. deck",
    "Foyer and hallway": "Foyer", "Guest bedroom": "Guest", "Guest bathroom": "G. bath", "Laundry room": "Laundry", "Living room": "Living", "Large deck": "Deck" };
  window.HEARTH = {
    DECK,
    /** The house for the drawing (stage.js): floors top first, each room's progress and contents, the next step. */
    house: () => {
      const facts = houseFacts(), st = deckState(), phases = S.get("phases", SEED_PHASES);
      const deckNext = DECK.stages.find((x) => !(st[x.id] || {}).done);
      let next = deckNext ? "deck: " + deckNext.name : "";
      if (!next) for (const p of phases) { const t = (p.tasks || []).find((x) => !x.done); if (t) { const rm = roomList().find((r) => r.id === p.room); next = `${rm ? rm.name : "house"}: ${t.title}`; break; } }
      return { facts, next, floors: FLOORS.map((F) => ({ ...F, rooms: roomList().filter((r) => +r.floor === F.n).map((r) => { const R = roomFacts(r.id); return { id: r.id, name: r.name, short: SHORT[r.name] || r.name, type: r.type, pct: R.pct, items: R.assets.length, value: R.value }; }) })) };
    },
    inspectRoom: (id, opts) => {
      inspectedRoomId = id;
      paintInspector();
      if (id && !(opts && opts.from3D) && window.HEARTH && window.HEARTH.focusRoom3D) {
        window.HEARTH.focusRoom3D(id);
      }
    },
    /** Every room, floor by floor (top first), with what Hearth knows about it: for the painted house (room.js). */
    rooms: () => FLOORS.flatMap((F) => roomList().filter((r) => +r.floor === F.n).map((r) => {
      const R = roomFacts(r.id);
      return { id: r.id, name: r.name, short: SHORT[r.name] || r.name, floor: F.name, type: r.type, pct: R.pct, open: R.open, items: R.assets.length, value: R.value,
        measured: !!(r.w && r.l), projects: R.projects.map((p) => ({ id: p.id, title: p.title.replace(/^Phase \d+ · /, ""), pct: progressOf(p) })) };
    })),
    photos: () => PHOTOS.slice(),
    wanted: () => WANTED.slice(),
    openPhoto: (p) => openPhoto(p),
    /** The deck refurbish: stages done, the next one. */
    deckStages: () => { const st = deckState(); return { done: DECK.stages.filter((x) => (st[x.id] || {}).done).length, total: DECK.stages.length, next: DECK.stages.find((x) => !(st[x.id] || {}).done) || null, room: "deck2" }; },
    maint: () => S.get("maint", SEASONAL_MAINT).slice(),
    /** Open one of the tool tabs: house, phases, inv, upkeep. */
    show: (tab) => { const b = $("#t-" + tab); if (b && b.getAttribute("aria-selected") !== "true") b.click(); },
    data: () => ({
      deck: deckState(),
      rooms: S.list("rooms"),
      projects: S.list("projects"),
      assets: S.list("assets"),
      requests: S.list("requests"),
      materials: S.list("materials"),
      phases: S.get("phases", SEED_PHASES),
      checked: S.get("checked", {}),
      checks: CHECKS,
    }),
  };

  for (const s of DECK.stages) { const st = deckState()[s.id]; if (st && st.date) publishDeck(s, st); }
  { const ms = S.get("maint", SEASONAL_MAINT);   // ticked before upkeep recurred: log it on its date and move it on
    if (ms.some((m) => m.done)) S.set("maint", ms.map((m) => (m.done ? rollMaint(m, m.date) : m))); }
  if (window.PB) {
    for (const m of S.get("maint", SEASONAL_MAINT)) {
      PB.deadlines.publish({ title: m.title, date: m.date, source: "hearth", kind: "maintenance", ref: m.id, done: !!m.done });
    }
  }

  app.innerHTML = `
    <div class="tabs" role="tablist">
      <button class="tab" role="tab" id="t-house" aria-controls="p-house">House</button>
      <button class="tab" role="tab" id="t-phases" aria-controls="p-phases">Renovations</button>
      <button class="tab" role="tab" id="t-inv" aria-controls="p-inv">Inventory</button>
      <button class="tab" role="tab" id="t-upkeep" aria-controls="p-upkeep">Upkeep</button>
    </div>

    <section id="p-house" role="tabpanel" class="grid">
      <div class="glass lit span-12 h-totals" id="h-totals"></div>
      <div class="glass span-12 h-section" id="h-section"><h2>The house in section</h2><p class="sub">Every room, floor by floor: each one fills as its renovation gets done. Tap a room to open it.</p><div class="h-section-frame"></div></div>
      <div class="glass span-12 h-3d-card" id="h-3d-host"></div>
      <div class="span-12" id="h-room-view" hidden></div>
      <div class="glass span-12 h-filter-bar">
        <input type="search" id="h-room-q" placeholder="Filter 19 spaces by name, note, or floor…" aria-label="Filter rooms">
        <div class="row-actions" id="h-room-filters">
          <button class="btn quiet small" type="button" data-rf="all">All</button>
          <button class="btn quiet small" type="button" data-rf="reno">Active Reno</button>
          <button class="btn quiet small" type="button" data-rf="inv">Has Items</button>
          <button class="btn quiet small" type="button" data-rf="fv">Not measured</button>
        </div>
      </div>
      <div class="span-12 h-floors" id="h-floors"></div>
      <div class="glass span-12" id="h-photos" hidden></div>
      <details class="glass span-12 h-fold">
        <summary>Room sizes: measure a room, or add one</summary>
        <p class="sub">Measure a room once and the drawing above uses it. Add a space the list is missing.</p>
        <div id="h-rooms"></div>
        <form class="form" id="h-room" style="margin-top:10px">
          <label class="f">Room<input name="name" required maxlength="40" placeholder="Workshop"></label>
          <label class="f">Type<select name="type">${ROOM_TYPES.map((t) => `<option>${t}</option>`).join("")}</select></label>
          <label class="f">Floor<select name="floor">${FLOORS.map((f) => `<option value="${f.n}">${f.name}</option>`).join("")}</select></label>
          <label class="f">Width ft<input name="w" type="number" min="0" step="0.1"></label>
          <label class="f">Length ft<input name="l" type="number" min="0" step="0.1"></label>
          <button class="btn quiet" type="submit">Add room</button>
        </form>
      </details>
    </section>

    <section id="p-phases" role="tabpanel" class="grid">
      <div class="span-12 h-next" id="h-next" hidden></div>
      <div class="glass lit span-12">
        <h2>Renovations, room by room</h2>
        <p class="sub">Each project belongs to a room and fills up as you tick its steps.</p>
        <div id="h-plate" class="h-plate"></div>
        <div id="h-phases-list"></div>
        <details class="h-fold h-add" id="h-proj-fold">
          <summary>Add a project</summary>
          <form class="form" id="h-proj">
            <label class="f wide">New project<input name="title" required maxlength="120" placeholder="Kitchen backsplash, guest bath vanity…"></label>
            <label class="f">Room<select name="room"></select></label>
            <details class="h-more"><summary>More: budget and target date</summary>
              <label class="f">Budget $<input name="budget" type="number" min="0" step="1"></label>
              <label class="f">Target date<input name="due" type="date"></label>
            </details>
            <button class="btn" type="submit">Add project</button>
          </form>
        </details>
        <details class="h-fold h-log"><summary>Done-work log</summary><div id="h-projects"></div></details>
      </div>
      <details class="span-12 h-jobbook" id="h-jobbook">
        <summary><b>The deck job book</b><small>Materials and prices, field requests, specs, the permit, loads and snow</small></summary>
        <div class="h-jobbook-grid">
          <p class="sub h-jobbook-lede">The second-floor deck refurbish, drawn to blueprint revision 7. Each part opens on its own.</p>
          <div id="h-deck"></div>
          <details class="h-fold" id="h-fold-mats"><summary>Materials and prices</summary>
            <div id="p-mats" class="grid h-supp-grid">
              <div class="glass span-4"><div class="stat-k">Planned materials</div><div class="stat-v big" id="h-cost-plan">—</div><div class="stat-s" id="h-cost-plan-s"></div></div>
              <div class="glass span-4"><div class="stat-k">Spent so far</div><div class="stat-v big" id="h-cost-act">—</div><div class="stat-s" id="h-cost-act-s">Projects and receipts</div></div>
              <div class="glass span-4"><div class="stat-k">Items priced</div><div class="stat-v big" id="h-cost-sku">0 / 13</div><div class="stat-s">Only prices you enter</div></div>
              <div class="span-12">
                <div class="row-actions">
                  <form class="row-actions">
                    <label class="f">Phase <select id="h-mat-phase"><option value="all">All</option><option value="1">P1</option><option value="2">P2</option><option value="3">P3</option><option value="4">P4</option></select></label>
                    <label class="f">Kind <select id="h-mat-cat"><option value="all">All</option><option>lumber</option><option>flashing</option><option>sealant</option><option>concrete</option><option>fasteners</option><option>finish</option></select></label>
                  </form>
                </div>
                <div class="scroll-x"><table class="t h-mats-t"><thead><tr><th>Phase</th><th>Item</th><th>Kind</th><th class="n">Qty</th><th class="n">Unit $</th><th class="n">Line $</th><th>Status</th><th></th></tr></thead><tbody id="h-mats-body"></tbody></table></div>
                <button class="btn quiet small" id="h-basis-btn" type="button">Send the materials total to Records</button>
              </div>
            </div>
          </details>
          <details class="h-fold"><summary>Field requests: measure on site</summary>
            <p class="sub">Measurements to take before a phase starts.</p>
            <div id="h-reqs-list"></div>
            <form class="form" id="h-req-form" style="margin-top:12px">
              <label class="f wide">New field request<input name="title" required maxlength="160" placeholder="Check ledger flashing depth under slider door"></label>
              <label class="f">Phase<select name="phase"><option value="1">Phase 1</option><option value="2">Phase 2</option><option value="3">Phase 3</option><option value="4">Phase 4</option><option value="5">Phase 5</option></select></label>
              <label class="f">Room<select name="room"></select></label>
              <button class="btn quiet" type="submit">Log request</button>
            </form>
          </details>
          <details class="h-fold"><summary>Spec library: fasteners, flashing, joists</summary><div id="h-specs"></div></details>
          <details class="h-fold"><summary>Do you need a permit?</summary><div id="h-permit"></div></details>
          <details class="h-fold"><summary>Loads, snow and the permit rules, with sources</summary><div id="p-checks" class="h-supp"></div></details>
          <details class="h-fold" id="h-ops-fold"><summary>Buying list and the house's shutoffs</summary><div id="h-ops-host"></div></details>
        </div>
      </details>
    </section>

    <section id="p-inv" role="tabpanel" class="grid">
      <div class="glass lit span-12" id="h-inv-top"></div>
      <div class="glass span-12">
        <div class="row-actions" style="justify-content:space-between"><h2>Everything in the house</h2>
          <form class="row-actions"><label class="f">Search <input type="search" id="h-inv-q" placeholder="model, serial, item…"></label><label class="f">Room <select id="h-inv-room"><option value="all">All rooms</option></select></label>
            <label class="f">Kind <select id="h-inv-kind"><option value="all">All</option><option>appliance</option><option>furniture</option><option>electronics</option><option>fixture</option><option>tools</option><option>decor</option><option>outdoor</option><option>other</option></select></label></form></div>
        <div id="h-assets"></div>
      </div>
      <div class="glass span-12">
        <h2>Add an item</h2>
        <form class="form" id="h-asset">
          <label class="f wide">Item<input name="name" required maxlength="80" placeholder="Refrigerator, sectional sofa, washer…"></label>
          <label class="f">Room<select name="room"></select></label>
          <label class="f">To replace $<input name="value" type="number" min="0" step="1" placeholder="cost to replace today"></label>
          <details class="h-more"><summary>More: kind, model, serial, price, warranty, receipt</summary>
          <label class="f">Kind<select name="kind"><option>appliance</option><option>furniture</option><option>electronics</option><option>fixture</option><option>tools</option><option>decor</option><option>outdoor</option><option>other</option></select></label>
          <label class="f">Category<select name="category">${CATS.map((c) => `<option>${c.category}</option>`).join("")}<option>other</option></select></label>
          <label class="f">Brand / model<input name="model" maxlength="60"></label>
          <label class="f">Serial<input name="serial" maxlength="60"></label>
          <label class="f">Bought<input name="purchased" type="date"></label>
          <label class="f">Paid $<input name="paid" type="number" min="0" step="1"></label>
          <label class="f">Would sell for $<input name="market" type="number" min="0" step="1" placeholder="if you know"></label>
          <label class="f">Warranty until<input name="warranty" type="date"></label>
          <label class="f wide">Receipt location<input name="receipt" maxlength="120" placeholder="Drive folder, drawer"></label>
          </details>
          <button class="btn" type="submit">Add item</button>
        </form>
      </div>
    </section>

    <section id="p-upkeep" role="tabpanel" class="grid">
      <div class="glass span-12">
        <h2>Seasonal maintenance</h2>
        <p class="sub">Mountain-home deadlines; each one shows in the hub's Time.</p>
        <div id="h-maint"></div>
      </div>
      <details class="glass span-12 h-fold">
        <summary>Code and trade checklists, room by room</summary>
        <form class="form"><label class="f">Room type<select id="h-ctype">${[...new Set(CHECKS.map((c) => c.room))].map((r) => `<option>${r}</option>`).join("")}</select></label></form>
        <div id="h-checks"></div>
      </details>
    </section>
  `;

  const stat = (k, v, tone) => h("div.h-stat" + (tone ? "." + tone : ""), null, h("small", null, k), h("b", null, v));
  /* one project card (Renovations and the room view): room, title, progress, tasks, status, the Records link */
  function projectCard(p, full) {
    const D = window.HEARTH.data(), rm = D.rooms.find((r) => r.id === p.room), pct = progressOf(p);
    const gate = typeof p.id === "number" ? phaseGateStatus(p.id) : null, isDeck = +p.id === 1;
    const tasks = p.tasks || [];
    const save = (patch) => { S.set("phases", S.get("phases", SEED_PHASES).map((x) => (x.id === p.id ? { ...x, ...patch } : x))); paint(); };
    const pRef = hRef("phase", p.id);
    return h("div.phase-card.h-proj", { "data-phase-id": p.id, ...(full ? { "data-rec": pRef } : {}) },
      h("div.kv", { style: "border-bottom:none;padding:0 0 4px" },
        h("span", null, h("span.h-room-tag", null, rm ? `${rm.name} · ${floorOf(rm).name}` : "Whole house"), h("br"), h("b", null, p.title.replace(/^Phase \d+ · /, ""))),
        h("b.h-pct", null, progressFull(p).underway ? "under way" : pct + "%")),
      h("div.bar-mini", null, h("i", { style: `width:${pct}%` })),
      p.summary ? h("p.stat-s", { style: "margin:6px 0 8px" }, p.summary) : null,
      isDeck ? h("p.stat-s", null, `It fills up as you finish its ${DECK.stages.length} stages.`) : null,
      openSteps(p) ? h("button.btn.small.h-open-steps", { type: "button", onclick: () => window.HEARTH.openNext(p.id) }, isDeck ? "Open the stages" : "Open the steps") : null,
      !isDeck && full ? h("div.h-tasks", null,
        ...tasks.map((t) => h("label.h-task", null, h("input", { type: "checkbox", ...(t.done ? { checked: "" } : {}), onchange: (e) => save({ tasks: tasks.map((x) => (x.id === t.id ? { ...x, done: e.target.checked } : x)) }) }), " ", t.title)),
        full ? h("form.h-task-add", { onsubmit: (e) => { e.preventDefault(); const v = e.target.t.value.trim(); if (!v) return; save({ tasks: [...tasks, { id: "t" + Date.now().toString(36), title: v, done: false }], status: p.status === "not-started" ? "in-progress" : p.status }); } },
          h("input", { name: "t", maxlength: 120, placeholder: "Add a step (buy tile, demo, paint…)" }), h("button.btn.quiet.small", { type: "submit" }, "Add")) : null) : null,
      full ? h("details.h-more", null, h("summary", null, "More: status, documents, photos"), h("div.row-actions", null,
        h("select", { "aria-label": `Status for ${p.title}`, onchange: (e) => {
          const v = e.target.value;   // the gate holds: starting a project it lists as not ready asks first
          if (gate && !gate.ready && p.status === "not-started" && v !== "not-started" &&
              !confirm(`${p.title} is not ready to start (${gate.missing.join(", ")}). Mark it ${v.replace("-", " ")} anyway?`)) { e.target.value = p.status; return; }
          save({ status: v });
        } },
          ...["not-started", "in-progress", "completed"].map((st) => h("option", { value: st, ...(p.status === st ? { selected: "" } : {}) }, st.replace("-", " ")))),
        gate && p.status === "not-started" ? h("span.pill." + (gate.ready ? "gate-ok" : "gate-hold"), null, gate.ready ? "Ready to start" : "Before starting: " + gate.missing.join(" · ")) : null,   // the gate means something only before a job starts
        p.budget ? h("span.pill", null, `budget ${usd(p.budget)}`) : null, p.due ? h("span.pill", null, `target ${p.due}`) : null,
        h("button.btn.quiet.small", { type: "button", "data-action": "file-records", onclick: () => fileInRecords(pRef, `${p.title.replace(/^Phase \d+ · /, "")} · permit, invoice or warranty`, "home", p.summary || "") }, "File a document"),
        h("button.btn.quiet.small", { type: "button", "data-action": "add-photos", onclick: () => photosInArgus(pRef, p.title.replace(/^Phase \d+ · /, ""), p.status === "completed" ? "after" : "before", "phase-" + p.id) }, p.status === "completed" ? "Add after photos" : "Add before photos"),
        p.status !== "not-started" ? h("button.btn.quiet.small", { type: "button", "data-action": "installed", onclick: () => recordInstalled(p) }, "Record what was installed") : null)) : null,
      full ? trailLine(trail(pRef)) : null);
  }
  // The inventory list holds an item's one canonical row (it carries the record reference links and deadlines open); the room
  // inspector shows a copy without it, so a reference never matches two places on the page.
  function assetRow(x, copy) {
    const D = window.HEARTH.data(), rm = D.rooms.find((r) => r.id === x.room), left = x.warranty ? Math.round((new Date(x.warranty + "T12:00:00") - new Date(day() + "T12:00:00")) / 864e5) : null;
    const v = assetValue(x);
    const aRef = hRef("asset", x.id), t = trail(aRef);
    return h("div.kv.h-asset", { "data-asset": x.id, ...(copy === true ? {} : { "data-rec": aRef }) },
      h("span", null, h("b", null, x.name), h("div.stat-s", null, [x.kind || x.category, rm ? rm.name : "", x.model, x.serial ? "SN " + x.serial : "", x.purchased ? "bought " + x.purchased : "", x.receipt].filter(Boolean).join(" · ")),
        trailLine(t), upkeepLine(x),
        h("div.row-actions.h-asset-acts", null,
          h("button.btn.quiet.small", { type: "button", "data-action": "file-records", onclick: () => fileInRecords(aRef, `${x.name} · ${x.warranty ? "warranty" : "receipt"}`, x.warranty ? "warranty" : "home", [x.model, x.serial ? "SN " + x.serial : ""].filter(Boolean).join(" · ")) }, t.docs.length ? "Another document" : "File a document"),
          h("button.btn.quiet.small", { type: "button", "data-action": "add-photos", onclick: () => photosInArgus(aRef, x.name, "single", "item-" + x.id) }, "Add photos"),
          h("button.btn.quiet.small", { type: "button", "data-action": "cover", onclick: () => coverInAegis(aRef, x.name) }, t.cover.length ? "Change cover" : "Covered by…"),
          h("button.btn.quiet.small", { type: "button", "data-action": "upkeep", onclick: () => setUpkeep(x) }, x.upkeep ? "Upkeep…" : "Set upkeep"))),
      h("span.h-asset-side", null, h("b", null, known(x.value) ? usd(v) : "no value yet"), known(x.paid) ? h("small", null, `paid ${usd(x.paid)}`) : null,
        known(x.market) ? h("small", null, `sells ~${usd(x.market)}`) : null,
        left == null ? null : h("span.pill" + (left < 60 ? ".hot" : ""), null, left < 0 ? "warranty over" : `warranty ${left} d`),
        h("button.btn.quiet.small", { type: "button", "aria-label": "Edit the value of " + x.name, onclick: () => { const nv = prompt(`What would it cost to replace ${x.name} today ($)? Leave empty if you do not know.`, x.value ?? ""); if (nv === null) return; S.update("assets", x.id, { value: nv === "" || !Number.isFinite(+nv) ? null : +nv }); paint(); } }, "Value"),
        h("button.btn.quiet.small", { type: "button", "aria-label": "Remove " + x.name, onclick: () => { if (confirm("Remove " + x.name + "?")) { S.remove("assets", x.id); if (window.PB) { PB.deadlines.unpublish("hearth", aRef); PB.deadlines.unpublish("hearth-warranty", aRef); } paint(); } } }, "×")));
  }
  function paintInspector(still) {   // the room you tapped: in the drawing, or a room card (still: repaint in place, no scroll)
    const el = $("#h-room-view"); if (!el) return;
    const rm = inspectedRoomId && roomList().find((r) => r.id === inspectedRoomId);
    if (!rm) { el.hidden = true; el.replaceChildren(); return; }
    const F = roomFacts(rm.id), fl = floorOf(rm); el.hidden = false;
    /* one phone screen or two (second room, round 2): its photos and where it stands first, every item and the size under a fold */
    const mine = PHOTOS.filter((p) => p.roomId === rm.id), want = WANTED.filter((w) => w.roomId === rm.id), allA = roomAll === rm.id;
    const shownA = allA ? F.assets : F.assets.slice(0, 3);
    const to3D = (mode) => { if (window.HEARTH && window.HEARTH.focusRoom3D) window.HEARTH.focusRoom3D(rm.id, mode); };
    el.replaceChildren(h("article.glass.lit.h-room", null,
      h("div.h-room-head", null,
        h("div", null, h("p.kicker", null, fl.name), h("h2", null, rm.name), h("p.sub", null, [rm.w && rm.l ? `${rm.w} × ${rm.l} ft (${Math.round(rm.w * rm.l)} ft²)` : "Not measured yet", rm.notes].filter(Boolean).join(" · "))),
        h("button.btn.quiet.small", { type: "button", onclick: () => { inspectedRoomId = null; paintInspector(); } }, "Close")),
      mine.length ? h("div.h-photos.h-photos-room", null, ...mine.slice(0, 4).map((p) => photoTile(p, false))) : null,
      ...want.slice(0, 1).map((w) => h("p.h-none", null, "Photo still to take: " + w.need)),
      h("div.h-stats", null, stat("Renovation", F.pct == null ? "none planned" : F.pct + "%", F.pct === 100 ? "good" : ""), stat("Open steps", String(F.open)), stat("Items", String(F.assets.length)), stat("Worth", F.assets.length ? usd(F.value) : "—")),
      F.projects.length ? h("h3", null, F.projects.length === 1 ? "The project" : "Projects") : null,
      F.projects.length ? h("div", null, ...F.projects.map((p) => projectCard(p, false))) : null,
      F.assets.length ? h("h3", null, "What is in it") : null,
      F.assets.length ? h("div", null, ...shownA.map((a) => assetRow(a, true))) : null,
      F.assets.length > shownA.length ? h("button.btn.quiet.small", { type: "button", onclick: () => { roomAll = rm.id; paintInspector(true); } }, `Show all ${F.assets.length} items`) : null,
      h("div.row-actions.h-room-adds", null,
        h("button.btn.quiet.small", { type: "button", onclick: () => { $("#t-phases").click(); const f = $("#h-proj"); const fold = $("#h-proj-fold"); if (fold) fold.open = true; f.room.value = rm.id; f.title.focus(); } }, "+ A project here"),
        h("button.btn.quiet.small", { type: "button", onclick: () => { $("#t-inv").click(); const f = $("#h-asset"); f.room.value = rm.id; f.name.focus(); } }, "+ An item here")),
      h("details.h-more.h-room-more", null, h("summary", null, "More: its size and the 3D house"),
        h("form.h-dim-inline", {
          onsubmit: (e) => {
            e.preventDefault();
            const wv = parseFloat(e.target.w.value), lv = parseFloat(e.target.l.value);
            S.update("rooms", rm.id, { w: wv > 0 ? wv : null, l: lv > 0 ? lv : null });
            toast(`Saved the size of ${rm.name}`);
            paint();
          }
        },
          h("span.stat-s", null, "Size in feet:"),
          h("input", { name: "w", type: "number", step: "0.1", min: "0", placeholder: "Width", "aria-label": "Width in feet", value: rm.w ?? "" }),
          h("span.stat-s", null, "×"),
          h("input", { name: "l", type: "number", step: "0.1", min: "0", placeholder: "Length", "aria-label": "Length in feet", value: rm.l ?? "" }),
          h("button.btn.quiet.small", { type: "submit" }, "Save size")),
        h("div.row-actions", null,
          h("button.btn.quiet.small", { type: "button", onclick: () => to3D("walkthrough") }, "Walk through it in 3D"),
          h("button.btn.quiet.small", { type: "button", onclick: () => to3D("dollhouse") }, "See it in the doll's house")),
        mine.length > 4 ? h("div.h-photos.h-photos-room", null, ...mine.slice(4).map((p) => photoTile(p, false))) : null,
        ...want.slice(1).map((w) => h("p.h-none", null, "Photo still to take: " + w.need)))));
    if (!still) try { el.scrollIntoView({ block: "start", behavior: "smooth" }); } catch (_) { /* old browser */ }
  }
  /* the House tab: totals and every floor's rooms */
  let roomFilter = "all";
  function paintHouse() {
    const f = houseFacts(), box = $("#h-totals"), fl = $("#h-floors"); if (!box || !fl) return;
    const allRooms = roomList(), measuredN = allRooms.filter((r) => r.w && r.l).length;
    box.replaceChildren(h("p.kicker", null, "The house"), h("div.h-stats", null,
      stat("Renovation done", f.pct + "%", f.pct === 100 ? "good" : ""), stat("Measured spaces", `${measuredN} / ${allRooms.length}`), stat("Items recorded", String(f.items)), stat("Contents worth", usd(f.value))),
      h("p.sub", null, f.soon.length ? "Next warranty to end: " + f.soon.map((w) => `${w.name} (${w.until})`).join(", ") + "." : "Tap a room in the drawing or below to see its projects and what is in it."));
    const rq = ($("#h-room-q") ? $("#h-room-q").value : "").trim().toLowerCase();
    fl.replaceChildren(...FLOORS.map((F) => {
      const rooms = roomList().filter((r) => {
        if (+r.floor !== F.n) return false;
        if (rq && !(`${r.name} ${r.notes || ""} ${F.name} ${r.type}`).toLowerCase().includes(rq)) return false;
        const R = roomFacts(r.id);
        if (roomFilter === "reno") return R.projects.length > 0;
        if (roomFilter === "inv") return R.assets.length > 0;
        if (roomFilter === "fv") return !(r.w && r.l);
        return true;
      });
      if (!rooms.length) return null;
      return h("section.glass.h-floor", { "data-floor": F.id }, h("div.h-floor-head", null, h("h2", null, F.name), h("span.stat-s", null, F.sub)),
        h("div.h-room-grid", null, ...rooms.map((r) => {
          const R = roomFacts(r.id);
          return h("button.h-room-card" + (r.type === "outdoor" ? ".outdoor" : "") + (inspectedRoomId === r.id ? ".on" : ""), { type: "button", "data-room": r.id, onclick: () => window.HEARTH.inspectRoom(r.id) },
            h("b", null, r.name), h("span.h-room-meta", null, `${R.assets.length} item${R.assets.length === 1 ? "" : "s"}${R.value ? " · " + usd(R.value) : ""}`),
            h("span.bar-mini", null, h("i", { style: `width:${R.pct || 0}%` })), h("span.h-room-pct", null, R.pct == null ? "no work planned" : `${R.pct}% renovated · ${R.projects.length} project${R.projects.length === 1 ? "" : "s"}`));
        })));
    }).filter(Boolean));
  }
  function paintInventory() {
    const top = $("#h-inv-top"), list = $("#h-assets"); if (!top || !list) return;
    const all = S.list("assets"), rooms = roomList(), selR = $("#h-inv-room"), selK = $("#h-inv-kind");
    const nOpt = selR.querySelectorAll ? selR.querySelectorAll("option").length : 0;
    if (nOpt !== rooms.length + 1) { const keep = selR.value; selR.replaceChildren(h("option", { value: "all" }, "All rooms"), ...rooms.map((r) => h("option", { value: r.id }, `${r.name} (${floorOf(r).name})`))); selR.value = keep || "all"; }
    const rv = selR.value || "all", kv = selK.value || "all";
    const iq = ($("#h-inv-q") ? $("#h-inv-q").value : "").trim().toLowerCase();
    const vis = all.filter((a) => (rv === "all" || a.room === rv) && (kv === "all" || (a.kind || "other") === kv) && (!iq || `${a.name || ""} ${a.model || ""} ${a.serial || ""} ${a.category || ""}`.toLowerCase().includes(iq)));
    const T = valueTotals(all), total = T.replace, paidT = T.paid;
    const byKind = {}; for (const a of all) byKind[a.kind || "other"] = (byKind[a.kind || "other"] || 0) + assetValue(a);
    top.replaceChildren(h("p.kicker", null, "Inventory"), h("div.h-stats", null, stat("Items", String(all.length)), stat("To replace", usd(total)), stat("Paid", usd(paidT)), stat("Would sell for", T.market ? usd(T.market) : "—"), stat("No value yet", String(T.unvalued), T.unvalued ? "warn" : "good"), stat("Rooms with items", String(new Set(all.map((a) => a.room)).size) + " of " + rooms.length)),
      Object.keys(byKind).length ? h("p.sub", null, Object.entries(byKind).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${usd(v)}`).join(" · ")) : h("p.sub", null, "Record what is in each room: it totals for insurance (Aegis) and shows beside net worth in Midas."));
    const cut = !invAll && !iq && vis.length > 15, shownV = cut ? vis.slice(0, 15) : vis;   // about five phone screens, then Show more
    const groups = rooms.map((r) => ({ r, items: shownV.filter((a) => a.room === r.id) })).filter((g) => g.items.length);
    const loose = shownV.filter((a) => !rooms.some((r) => r.id === a.room));
    list.replaceChildren(...(vis.length ? [...groups.map((g) => h("div.h-inv-group", null, h("h3", null, `${g.r.name} `, h("small", null, `${floorOf(g.r).name} · ${usd(g.items.reduce((s, a) => s + assetValue(a), 0))}`)), ...g.items.map(assetRow))),
      ...(loose.length ? [h("div.h-inv-group", null, h("h3", null, "No room"), ...loose.map(assetRow))] : []),
      ...(cut ? [h("button.btn.quiet.small", { type: "button", onclick: () => { invAll = true; paintInventory(); } }, `Show all ${vis.length} items`)] : [])] : [h("p.empty", null, "No items recorded yet.")]));
  }

  /* ---- The project the gold button names (22 Dec 2026): its next step first, then every step, each one a tap to tick, and what
     changed said back with Undo. The deck refurbish counts the deck's eight stages (hearth.deck.stages.v1); any other project its own
     steps (phases[].tasks). Nothing new is stored: the same records the job book and the project cards always used. ---- */
  let focusId = null, justDone = null, deskOpen = false, openedAt = 0;
  /* The card lives in the room, right under the gold button (second room, round 2): the gold button unfolds it there, Close folds it. */
  const DESK = document.querySelector("[data-hearth-desk]");
  if (DESK && $("#h-next")) DESK.append($("#h-next"));
  const inDesk = () => !!(DESK && DESK.contains($("#h-next")));
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const niceDate = (iso) => { const d = new Date(String(iso).slice(0, 10) + "T12:00:00"); return isNaN(d) ? iso : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); };
  const DECK_PROJECT = { id: 1, title: "Second-floor deck refurbish", room: "deck2", status: "in-progress" };
  function stepsOf(p) {
    if (+p.id === 1) { const st = deckState(); return DECK.stages.map((x, i) => ({ id: x.id, title: x.name, done: !!(st[x.id] || {}).done, date: (st[x.id] || {}).date || "", n: i + 1 })); }
    return (p.tasks || []).map((t, i) => ({ id: t.id, title: t.title, done: !!t.done, n: i + 1 }));
  }
  function openSteps(p) { return stepsOf(p).filter((x) => !x.done).length; }
  function focusProject() {
    const ph = S.get("phases", SEED_PHASES), deck = ph.find((p) => +p.id === 1) || DECK_PROJECT;
    if (focusId != null) { const want = String(focusId) === "1" ? deck : ph.find((p) => String(p.id) === String(focusId)); if (want) return want; }
    if (openSteps(deck)) return deck;
    return ph.find((p) => +p.id !== 1 && openSteps(p)) || null;
  }
  const shortStep = (t) => (t.length > 44 && t.includes(":") ? t.split(":")[0] : t);
  function seeOnHouse(roomId) {
    try { if (window.__hearthRoom) window.__hearthRoom.choose(roomId); } catch (_) { /* the painting is optional */ }
    const stage = document.querySelector("[data-stage-slot]") || document.body;
    try { scrollTo({ top: Math.max(0, stage.getBoundingClientRect().top + scrollY - 60), behavior: PK.reduced && PK.reduced() ? "auto" : "smooth" }); } catch (_) { scrollTo(0, 0); }
  }
  function mark(p, sid, on) {
    let undo;
    if (+p.id === 1) {
      const all = deckState(), had = Object.prototype.hasOwnProperty.call(all, sid), prev = had ? { ...all[sid] } : null, s = DECK.stages.find((x) => x.id === sid);
      all[sid] = { ...(all[sid] || {}), done: on }; saveDeck(all); publishDeck(s, all[sid]);
      if (window.PB && on) PB.events.publish({ type: "deck.stage", pillar: "hearth", ref: s.id, title: s.name });
      undo = () => { const a = deckState(); if (had) a[sid] = prev; else delete a[sid]; saveDeck(a); if (had) publishDeck(s, prev); };
    } else {
      const ph = S.get("phases", SEED_PHASES), cur = ph.find((x) => x.id === p.id); if (!cur) return;
      const before = (cur.tasks || []).map((t) => ({ ...t }));
      S.set("phases", ph.map((x) => (x.id === p.id ? { ...x, tasks: before.map((t) => (t.id === sid ? { ...t, done: on } : t)) } : x)));
      undo = () => S.set("phases", S.get("phases", SEED_PHASES).map((x) => (x.id === p.id ? { ...x, tasks: before } : x)));
    }
    const fresh = (+p.id === 1 ? (S.get("phases", SEED_PHASES).find((x) => +x.id === 1) || DECK_PROJECT) : S.get("phases", SEED_PHASES).find((x) => x.id === p.id)) || p;
    const step = stepsOf(fresh).find((x) => x.id === sid), rm = roomList().find((r) => r.id === p.room), pct = progressOf(fresh);
    const left = openSteps(fresh), word = +p.id === 1 ? "stage" : "step";
    const say = on ? `Done: ${shortStep(step.title)}. ${rm ? rm.name : "This project"} is ${pct}% of the way now${left ? `, ${plural(left, word)} to go` : ", and every " + word + " is done"}.`
      : `${shortStep(step.title)} is open again.`;
    let used = false;
    const back = () => { if (used) return; used = true; undo(); justDone = null; paint(); toast("Put back as it was."); };
    justDone = { pid: p.id, say, undo: back }; focusId = p.id;
    paint(); if (!inDesk() || !deskOpen) toast(say, 8000, back);   // the card says it, with Undo: no second copy in a toast
  }
  function paintNext() {
    const box = $("#h-next"); if (!box) return;
    const p = focusProject(); if (!p) { box.hidden = true; box.replaceChildren(); if (inDesk()) DESK.hidden = true; return; }
    box.hidden = inDesk() && !deskOpen; if (inDesk()) DESK.hidden = box.hidden;
    const isDeck = +p.id === 1, steps = stepsOf(p), done = steps.filter((x) => x.done).length, next = steps.find((x) => !x.done);
    const rm = roomList().find((r) => r.id === p.room), word = isDeck ? "stage" : "step";
    const addStep = (e) => { e.preventDefault(); const v = e.target.t.value.trim(); if (!v) return; const ph = S.get("phases", SEED_PHASES);
      S.set("phases", ph.map((x) => (x.id === p.id ? { ...x, tasks: [...(x.tasks || []), { id: "t" + Date.now().toString(36), title: v, done: false }] } : x))); toast(`Added: ${v}`); paint(); };
    box.replaceChildren(h("article.h-next-card", { "data-project": String(p.id) },
      inDesk() ? null : h("p.h-next-kicker", null, rm ? `${rm.name} · ${floorOf(rm).name}` : "The whole house"),
      h("h2.h-next-title", null, p.title.replace(/^Phase \d+ · /, "")),
      h("div.h-next-bar", { role: "img", "aria-label": `${done} of ${steps.length} done` }, h("i", { style: `width:${steps.length ? (done / steps.length) * 100 : 0}%` })),
      h("p.h-next-count", null, steps.length ? `${done} of ${plural(steps.length, word)} done` : "No steps yet: add the first one below."),
      justDone && String(justDone.pid) === String(p.id) ? h("div.h-next-done", { role: "status" }, h("p", null, justDone.say),
        h("div.row-actions", null, h("button.btn.small", { type: "button", onclick: () => seeOnHouse(p.room) }, "See it on the house"), h("button.btn.quiet.small", { type: "button", "data-action": "undo", onclick: () => justDone && justDone.undo() }, "Undo"))) : null,
      next && !inDesk() ? h("div.h-next-step", null, h("small", null, `Next: ${word} ${next.n}`), h("b", null, next.title), next.date ? h("small", null, `Aiming for ${niceDate(next.date)}`) : null,
        h("button.btn.h-next-go", { type: "button", "data-action": "step-done", onclick: () => mark(p, next.id, true) }, "Mark it done")) : steps.length && !inDesk() ? h("p.h-next-step", null, h("b", null, `Every ${word} is done.`)) : null,
      steps.length ? h("ol.h-steps", null, ...steps.map((x) => h("li" + (x.done ? ".done" : "") + (next && x.id === next.id ? ".now" : ""), null,
        h("label", null, h("input", { type: "checkbox", "aria-label": `${word} ${x.n}: ${x.title}`, ...(x.done ? { checked: "" } : {}), onchange: (e) => mark(p, x.id, e.target.checked) }),
          h("span.h-step-t", null, h("span.h-step-n", null, `${x.n}.`), " ", x.title, x.date ? h("small", null, `by ${niceDate(x.date)}`) : null))))) : null,
      isDeck ? h("details.h-more", null, h("summary", null, "Target dates for each stage"),
        ...DECK.stages.map((s, i) => h("label.f.h-date-row", null, `${i + 1}. ${shortStep(s.name)}`, h("input", { type: "date", value: (deckState()[s.id] || {}).date || "", "aria-label": `Target date, stage ${i + 1}`,
          onchange: (e) => { const all = deckState(); all[s.id] = { ...(all[s.id] || {}), date: e.target.value }; saveDeck(all); publishDeck(s, all[s.id]); toast(e.target.value ? `Stage ${i + 1} aimed for ${niceDate(e.target.value)}; it shows in Time` : `Stage ${i + 1} has no date now`); } }))))
        : h("form.h-task-add", { onsubmit: addStep }, h("input", { name: "t", maxlength: 120, placeholder: "Add a step (buy tile, demo, paint…)", "aria-label": "New step" }), h("button.btn.quiet.small", { type: "submit" }, "Add")),
      h("div.row-actions.h-next-also", null,
        isDeck ? h("button.btn.quiet.small", { type: "button", onclick: () => { const j = $("#h-jobbook"); if (!j) return; j.open = true; if (PK.reveal) PK.reveal(j); else j.scrollIntoView(); } }, "The whole job book") : null,
        rm ? h("button.btn.quiet.small", { type: "button", onclick: () => { window.HEARTH.show("house"); window.HEARTH.inspectRoom(rm.id); } }, `Open ${rm.name}`) : null,
        inDesk() ? h("button.btn.quiet.small", { type: "button", onclick: () => closeDesk() }, "Fold it away") : null)));
  }
  /** The gold button: open a project (by id, or the one that is next) at its next step. */
  window.HEARTH.openNext = (pid) => {
    focusId = pid == null ? null : pid; if (justDone && String(justDone.pid) !== String(focusId)) justDone = null;
    deskOpen = true; openedAt = Date.now();
    if (!inDesk()) window.HEARTH.show("phases");
    paint(); dispatchEvent(new CustomEvent("hearth:desk"));
    const n = $("#h-next"); if (!n || n.hidden) return false;
    if (!inDesk()) { if (PK.reveal) PK.reveal(n); else n.scrollIntoView({ block: "start" }); return true; }
    /* in the room: the steps unfold under the gold button, which now marks the next one done. Land with a strip of the painting at the
       top, the gold card whole and the first steps under it, and keep it there while the page settles. */
    const gold = document.querySelector("[data-place-now]") || DESK;
    const bar = () => { const b = document.querySelector("header.bar"); return Math.max(56, b ? b.getBoundingClientRect().bottom : 56) + 8; };
    const put = () => { const t = gold.getBoundingClientRect().top - bar() - Math.min(110, Math.max(0, innerHeight - 700)); if (Math.abs(t) > 6) scrollBy(0, t); };
    put(); let mine = true; const stop = () => { mine = false; };
    addEventListener("wheel", stop, { once: true, passive: true }); addEventListener("touchstart", stop, { once: true, passive: true });
    [120, 400, 900, 1600].forEach((ms) => setTimeout(() => { if (mine && deskOpen) put(); }, ms));
    setTimeout(() => { mine = false; removeEventListener("wheel", stop); removeEventListener("touchstart", stop); }, 1800);
    return true;
  };
  function closeDesk() {
    deskOpen = false; justDone = null; paintNext(); dispatchEvent(new CustomEvent("hearth:desk"));
    const now = document.querySelector("[data-place-now]"); if (now && now.getBoundingClientRect().top < 0) now.scrollIntoView({ block: "start" });
  }
  window.HEARTH.deskOpen = () => deskOpen && inDesk();
  window.HEARTH.closeDesk = () => closeDesk();
  /** The project the desk holds and its next step, for the gold button while the desk is open (room.js). */
  window.HEARTH.focus = () => {
    const p = focusProject(); if (!p) return null;
    const steps = stepsOf(p), rm = roomList().find((r) => r.id === p.room);
    return { id: p.id, title: p.title.replace(/^Phase \d+ · /, ""), room: rm ? rm.name : "", roomId: p.room, word: +p.id === 1 ? "stage" : "step", next: steps.find((x) => !x.done) || null, done: steps.filter((x) => x.done).length, total: steps.length };
  };
  /** The gold button, desk open: mark the next step done (a second tap within a moment of opening is the same tap, not a mark). */
  window.HEARTH.markNext = () => {
    if (Date.now() - openedAt < 700) return false;
    const p = focusProject(); if (!p) return false; const n = stepsOf(p).find((x) => !x.done); if (!n) return false;
    mark(p, n.id, true); dispatchEvent(new CustomEvent("hearth:desk")); return true;
  };

  function paint() {
    const D = window.HEARTH.data();
    const roomName = (id) => (D.rooms.find((r) => r.id === id) || {}).name || "Whole house";
    paintInspector();

    // 0. The job plate: one ruled register line over the job book, read live from the same data
    const gatesClear = D.phases.filter((p) => phaseGateStatus(p.id).ready).length;
    const deckDoneN = DECK.stages.filter((s) => (D.deck[s.id] || {}).done).length;
    const openReqN = D.requests.filter((r) => r.status !== "resolved").length;
    $("#h-plate").textContent = `${D.phases.length} project${D.phases.length === 1 ? "" : "s"} in ${new Set(D.phases.map((p) => p.room)).size} rooms, ${D.phases.filter((p) => progressOf(p) === 100).length} done. The deck: ${deckDoneN} of ${DECK.stages.length} stages. ${openReqN} measurement${openReqN === 1 ? "" : "s"} still to take on site.`;
    paintNext();

    // 1. Projects, room by room (the deck refurbish is project 1)
    paintHouse(); paintPhotos(); paintInventory(); publishSummary();
    const phBox = $("#h-phases-list");
    phBox.replaceChildren(...D.phases.slice().sort((a, b) => (floorOf(D.rooms.find((r) => r.id === b.room) || {}).n - floorOf(D.rooms.find((r) => r.id === a.room) || {}).n) || 0).map((p) => projectCard(p, true)));

    // 2. The deck's stages live in the card at the top of Renovations (paintNext); the job book says where it stands and opens them
    const doneDeck = DECK.stages.filter((s) => (D.deck[s.id] || {}).done).length;
    $("#h-deck").replaceChildren(h("div.h-deck-line", null,
      h("span", null, h("b", null, `${doneDeck} of ${DECK.stages.length} stages done`), h("br"), h("span.stat-s", null, `${DECK.widthFt} × ${DECK.depthFt} ft · ${DECK.courses} courses of 2x6x12, staggered 12+11 / 5+12+6`)),
      h("button.btn.quiet.small", { type: "button", onclick: () => window.HEARTH.openNext(1) }, "The stages")));

    /* HEA-GEM-16 (2026-11-17): the TimberTech/Trex/IRC spec table (window.HEARTH_SPECS,
       specs.js) — searchable by part, product, or spec text; source PDFs linked. */
    const specBox = $("#h-specs");
    if (specBox && window.HEARTH_SPECS) {
      const q = (window.__hearthSpecQ || "").toLowerCase();
      const rows = window.HEARTH_SPECS.filter((r) => !q || (r.part + " " + r.product + " " + r.spec).toLowerCase().includes(q));
      specBox.replaceChildren(
        h("div", { style: "padding:10px 0 4px" },
          h("div.kv", null, h("b", null, "TimberTech, Trex and the residential code"), h("span.stat-s", null, `${rows.length} of ${window.HEARTH_SPECS.length}`)),
          h("label.f", { style: "display:block;margin:6px 0" }, "Look for ", Object.assign(h("input", { type: "search", placeholder: "fastener, flashing, joist…", value: window.__hearthSpecQ || "" }), {})),
          ...rows.slice(0, q || window.__hearthSpecAll ? rows.length : 10).map((r) => h("div.kv", null,
            h("span", null, h("b", null, `${r.value} ${r.unit}`), ` — ${r.spec} `, h("span.stat-s", null, `${r.part} · ${r.product} · ${r.page}`), r.flag ? h("span.pill warn", null, " unverified") : null, r.corrected ? h("span.pill", null, " corrected") : null),
            h("a", { href: r.url, target: "_blank", rel: "noopener", class: "stat-s" }, "guide ↗"))),
          !q && !window.__hearthSpecAll && rows.length > 10 ? h("button.btn.quiet.small", { type: "button", onclick: () => { window.__hearthSpecAll = true; paint(); } }, `Show all ${rows.length}`) : null
        )
      );
      const inp = specBox.querySelector("input[type=search]");
      if (inp) inp.oninput = () => { window.__hearthSpecQ = inp.value; paint(); const n = $("#h-specs input[type=search]"); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } };
    }

    /* HEA-GEM-17 (2026-11-19): the Kern County permit check, run against this deck as Hearth records it (window.HEARTH_PERMITS,
       permits.js; Muse-checked 9/10). It tests the four-condition exemption and says what the guide does not cover. */
    const permitBox = $("#h-permit");
    if (permitBox && window.HEARTH_PERMITS) {
      const P = window.HEARTH_PERMITS, area = DECK.widthFt * DECK.depthFt;
      const conds = [
        { t: "Not over 200 sq ft", ok: area <= 200, why: `${DECK.widthFt} × ${DECK.depthFt} ft = ${area} sq ft` },
        { t: "Not more than 30 in above grade", ok: false, why: "a 2nd-floor deck" },
        { t: "Not attached to the house", ok: false, why: "first board sits on the house ledger" },
        { t: "Does not serve the required exit door", ok: null, why: "not recorded: is the deck door the house's required exit (R311.4)?" },
      ];
      const fails = conds.filter((c) => c.ok === false).length;
      const mark = (c) => h("span.pill" + (c.ok === true ? ".gate-ok" : c.ok === false ? ".fail" : ".gate-hold"), null, c.ok === true ? "meets" : c.ok === false ? "fails" : "unknown");
      const list = (arr) => h("ul", { style: "margin:4px 0 8px 18px;padding:0" }, ...arr.map((x) => h("li", { style: "margin:3px 0" }, x)));
      permitBox.replaceChildren(
        h("div", { style: "padding:12px 0 4px;border-top:1px solid var(--line);margin-top:10px" },
          h("div.kv", null, h("b", null, "Kern County permit check"), h("span.stat-s", null, P.exemption.cite)),
          h("p.sub", { style: "margin:4px 0 8px" }, P.exemption.rule),
          ...conds.map((c) => h("div.kv", null, h("span", null, h("b", null, c.t), h("br"), h("span.stat-s", null, c.why)), mark(c))),
          h("p", { style: "margin:10px 0 4px" }, h("b", null, fails ? `A new or rebuilt deck like this needs a permit: ${fails} of 4 exemption conditions fail.` : "This deck would be permit-exempt.")),
          h("p.stat-s", { style: "margin:0 0 8px" }, "Not in the guide: whether replacing boards and flashing on the existing frame counts as an ordinary repair. Ask Kern Building Inspection before the demo-and-repair stage."),
          h("details", null, h("summary", null, "The numbers an inspector checks"),
            ...P.numbers.map((n) => h("div.kv", null, h("span", null, h("b", null, n.k), h("br"), h("span.stat-s", null, n.cite + (n.note ? " · " + n.note : ""))), h("span", null, n.v)))),
          h("details", null, h("summary", null, "How to apply, fees and inspections"), list(P.apply), list(P.inspections)),
          h("details", null, h("summary", null, "Fire clearance by June 1"), h("p.sub", null, P.fire.rule + " ", h("a", { href: P.fire.url, target: "_blank", rel: "noopener" }, P.fire.cite + " ↗"))),
          h("details", null, h("summary", null, "Sources"), list(P.sources.map(([t, u]) => h("a", { href: u, target: "_blank", rel: "noopener" }, t + " ↗")))),
        )
      );
    }

    // 3. General projects + room dropdowns
    $("#h-projects").replaceChildren(...D.projects.sort((a, b) => String(b.start || "").localeCompare(String(a.start || ""))).map((p) =>
      h("div.kv", null,
        h("span", null, h("b", null, p.title), h("br"), h("span.stat-s", null, `${roomName(p.room)}${p.start ? " · from " + p.start : ""}${p.done ? " · done " + p.done : " · underway"}${p.cost ? " · " + usd(p.cost) : ""}`)),
        p.done ? null : h("button.btn.quiet.small", { type: "button", onclick: () => { S.update("projects", p.id, { done: day() }); paint(); } }, "Done today")
      )
    ));
    const roomOpts = () => [h("option", { value: "" }, "Whole house"), ...FLOORS.flatMap((F) => D.rooms.filter((r) => +r.floor === F.n).map((r) => h("option", { value: r.id }, `${r.name} (${F.name})`)))];
    for (const sel of [$("#h-proj").room, $("#h-asset").room, $("#h-req-form").room]) { const keep = sel.value; sel.replaceChildren(...roomOpts()); if (keep) sel.value = keep; }   // a room picked from the room view survives the repaint

    // 4. Field Requests
    $("#h-reqs-list").replaceChildren(...(D.requests.length ? D.requests.map((req) =>
      h("div.kv", null,
        h("span", null,
          h("span.badge-phase", null, `P${req.phase}`), " ", h("b", null, req.title),
          h("div.stat-s", null, `${roomName(req.room)} · logged ${req.logged} · ${req.status === "resolved" ? `Done: ${req.answer || "checked"}` : "still to measure"}`)
        ),
        req.status === "resolved"
          ? h("button.btn.quiet.small", { type: "button", onclick: () => { S.update("requests", req.id, { status: "open" }); paint(); } }, "Reopen")
          : h("button.btn.small", {
            type: "button",
            onclick: () => {
              const ans = prompt(`Field measurement / note for "${req.title}":`, req.answer || "Verified in field");
              if (ans == null) return;
              S.update("requests", req.id, { status: "resolved", answer: ans.trim(), resolvedAt: day() });
              if (req.room) {
                const rm = D.rooms.find((r) => r.id === req.room);
                if (rm) S.update("rooms", rm.id, { notes: (rm.notes ? rm.notes + " | " : "") + ans.trim() });
              }
              toast("Request resolved");
              paint();
            },
          }, "Record it")
      )
    ) : [h("p.empty", null, "No field requests.")]));

    // 5. Materials BOM + Costs (Planned vs Actual)
    const pFilt = $("#h-mat-phase").value, cFilt = $("#h-mat-cat").value;
    const allMats = D.materials;
    const visMats = allMats.filter((m) => (pFilt === "all" || String(m.phase) === pFilt) && (cFilt === "all" || m.category === cFilt));
    const pricedCount = allMats.filter((m) => m.unitCost != null && m.qty != null).length;
    const plannedTotal = allMats.reduce((s, m) => s + ((m.qty && m.unitCost) ? m.qty * m.unitCost : 0), 0);
    const actualSpent = D.projects.reduce((s, p) => s + (+p.cost || 0), 0) + allMats.reduce((s, m) => s + (+m.actualPaid || 0), 0);
    $("#h-cost-sku").textContent = `${pricedCount} / ${allMats.length}`;
    $("#h-cost-plan").textContent = pricedCount ? usd(plannedTotal) : "Unpriced";
    $("#h-cost-plan-s").textContent = `${allMats.length - pricedCount} still to price`;
    $("#h-cost-act").textContent = actualSpent ? usd(actualSpent) : "$0";

    /* HEA-GEM-16 basis sync (2026-11-17): write the cumulative capital-improvement
       materials total into Records' doc register (localStorage prometheus.records.docs)
       as one upserted property doc — Records' retention rules treat property-basis
       records as permanent. §H: no labor estimates are folded in; materials only. */
    const basisBtn = $("#h-basis-btn");
    if (basisBtn) basisBtn.onclick = () => {
      const total = Math.round(plannedTotal * 100) / 100;
      let docs = [];
      try { docs = JSON.parse(localStorage.getItem("prometheus.records.docs") || "[]"); } catch (_) { docs = []; }
      const rec = { id: "hearth-basis", title: "Capital improvements — Hearth BOM materials total (property basis)", category: "property", issuer: "Prometheus Hearth", serial: "", date: day(), due: "", where: "Hearth BOM", notes: `Cumulative planned materials total $${total.toFixed(2)} across ${allMats.length} BOM lines, synced from Hearth. Materials only — no labor. Keep permanently (property basis).` };
      const i = docs.findIndex((d) => d.id === "hearth-basis");
      if (i >= 0) docs[i] = { ...docs[i], ...rec }; else docs.push(rec);
      try { localStorage.setItem("prometheus.records.docs", JSON.stringify(docs)); toast(`Capital basis synced to Records: ${usd(total)}`); }
      catch (_) { toast("Records store unavailable in this browser"); }
    };

    const mb = $("#h-mats-body");
    mb.replaceChildren(...visMats.map((m) => {
      const lineTotal = (m.qty != null && m.unitCost != null) ? usd(m.qty * m.unitCost) : "—";
      const mRef = hRef("material", m.id);
      return h("tr.st-" + (m.status || "planned"), { "data-material-id": m.id, "data-rec": mRef },
        h("td", null, h("span.badge-phase", null, `P${m.phase}`)),
        h("td", null,
          h("b", null, m.name), " ", h("span.meta", null, `(${m.unit})`),
          trailLine(trail(mRef))
        ),
        h("td", null, m.category),
        h("td.n", { "data-k": "Qty" }, m.qty ?? "—"),
        h("td.n", { "data-k": "Each" }, m.unitCost != null ? "$" + Number(m.unitCost).toFixed(2) : "—"),
        h("td.n", { "data-k": "Line" }, lineTotal),
        h("td", null, h("span.h-status", null, m.status)),
        h("td", null,
          h("span.row-actions", null,
            h("button.btn.quiet.small", {
              type: "button",
              "data-action": "price-qty",
              onclick: () => {
                const qStr = prompt(`Quantity (${m.unit}s) for ${m.name}:`, m.qty ?? "");
                if (qStr === null) return;
                const cStr = prompt(`Unit cost ($) for ${m.name}:`, m.unitCost ?? "");
                if (cStr === null) return;
                const aStr = prompt(`Actual receipt spent ($) if purchased (blank if not bought yet):`, m.actualPaid ?? "");
                if (aStr === null) return;
                const prevPaid = +m.actualPaid || 0;
                const newPaid = aStr.trim() === "" ? null : +aStr;
                S.update("materials", m.id, {
                  qty: qStr.trim() === "" ? null : +qStr,
                  unitCost: cStr.trim() === "" ? null : +cStr,
                  actualPaid: newPaid,
                  status: aStr.trim() !== "" ? "purchased" : (cStr.trim() !== "" ? "quoted" : "planned"),
                });
                /* HEA-GEM-16 §F.3: purchases post to the shared money bus by DELTA so
                   re-editing a receipt never double-posts (amount is negative = money out). */
                if (window.PB && newPaid != null && newPaid !== prevPaid) {
                  try { PB.money.publish({ kind: "expense", amount: -(newPaid - prevPaid), date: day(), source: "hearth", label: m.name, ref: "hearth-mat-" + m.id + "-" + Date.now() }); } catch (_) {}
                }
                paint();
              },
            }, "Price / Qty"),
            h("button.btn.quiet.small", {
              type: "button",
              "data-action": "file-records",
              "data-item-id": m.id,
              onclick: () => fileInRecords(mRef, `${m.name} · receipt`, "home", `${m.category} (${m.unit}) for Hearth Phase ${m.phase}`),
            }, "File a receipt")
          )
        )
      );
    }));

    // 6. Rooms (click "Measure" to set W x L so canvas draws it)
    $("#h-rooms").replaceChildren(...(D.rooms.length ? D.rooms.map((r) => {
      const a = D.assets.filter((x) => x.room === r.id).length;
      const p = D.projects.filter((x) => x.room === r.id).length;
      return h("div.kv", null,
        h("span", null,
          r.phase ? h("span.badge-phase", null, `P${r.phase}`) : null, " ",
          h("b", null, r.name), " ",
          r.notes ? h("span.h-tag", null, r.notes) : null,
          h("div.stat-s", null, `${r.type} · ${floorOf(r).name}${r.w && r.l ? ` · ${r.w} × ${r.l} ft (${Math.round(r.w * r.l)} ft²)` : " · unmeasured"} · ${a} item${a === 1 ? "" : "s"} · ${p} project${p === 1 ? "" : "s"}`)
        ),
        h("span.row-actions", null,
          h("button.btn.quiet.small", {
            type: "button",
            onclick: () => {
              const wv = prompt(`Width (ft) for ${r.name}:`, r.w ?? ""); if (wv === null) return;
              const lv = prompt(`Length (ft) for ${r.name}:`, r.l ?? ""); if (lv === null) return;
              S.update("rooms", r.id, { w: +wv || null, l: +lv || null }); paint();
            },
          }, "Measure"),
          h("button.btn.quiet.small", {
            type: "button",
            onclick: () => { if (confirm("Remove " + r.name + "?")) { S.remove("rooms", r.id); paint(); } },
            "aria-label": "Remove " + r.name,
          }, "×")
        )
      );
    }) : [h("p.empty", null, "No rooms yet.")]));

    // 7. the mountain community Seasonal Maintenance
    const maints = S.get("maint", SEASONAL_MAINT);
    $("#h-maint").replaceChildren(...maints.map((m) =>
      h("div.kv", null,
        h("span.h-date", null,
          h("span.h-date-d", null, String(Number(m.date.slice(8, 10)))),
          h("span.h-date-m", null, MON[Number(m.date.slice(5, 7)) - 1] || "")
        ),
        h("label", null,
          h("input", {
            type: "checkbox", ...(m.done ? { checked: "" } : {}),
            onchange: (e) => {
              if (!e.target.checked) return;
              const done = rollMaint(m, day());   // done today: logged, and the next one comes due by its cadence
              S.set("maint", S.get("maint", SEASONAL_MAINT).map((x) => x.id === m.id ? done : x));
              if (window.PB) PB.deadlines.publish({ title: m.title, date: done.date, source: "hearth", kind: "maintenance", ref: m.id, done: false });
              toast(`${m.title}: done ${day()}, next due ${done.date}`);
              paint();
            },
          }),
          " ", h("b", null, m.title), h("div.stat-s", null, [m.date, m.cadence, m.last ? `last done ${m.last}` : ""].filter(Boolean).join(" · "))
        )
      )
    ));

    // 9. Room Checklists
    const ctype = $("#h-ctype").value;
    const list = CHECKS.filter((c) => c.room === ctype).sort((a, b) => a.order - b.order);
    $("#h-checks").replaceChildren(...list.map((c) =>
      h("div.kv", null,
        h("label", null,
          h("input", {
            type: "checkbox", ...(D.checked[c.id] ? { checked: "" } : {}),
            onchange: (e) => { const m = S.get("checked", {}); if (e.target.checked) m[c.id] = day(); else delete m[c.id]; S.set("checked", m); },
          }),
          " ", h("b", null, c.title),
          h("div.stat-s", null, `${c.phase} · ${c.trade} · ${c.check} `, c.url ? h("a", { href: c.url, target: "_blank", rel: "noopener" }, c.cite || "source") : (c.cite || ""))
        )
      )
    ));
  }

  $("#h-ctype").addEventListener("change", paint);
  $("#h-inv-room").addEventListener("change", paint);
  if ($("#h-inv-q")) $("#h-inv-q").addEventListener("input", paint);
  if ($("#h-room-q")) $("#h-room-q").addEventListener("input", paint);
  const rfWrap = $("#h-room-filters");
  if (rfWrap) rfWrap.querySelectorAll("[data-rf]").forEach((b) => {
    b.addEventListener("click", () => {
      roomFilter = b.dataset.rf;
      rfWrap.querySelectorAll("[data-rf]").forEach((x) => x.classList.toggle("hot", x === b));
      paintHouse();
    });
  });
  $("#h-inv-kind").addEventListener("change", paint);
  $("#h-mat-phase").addEventListener("change", paint);
  $("#h-mat-cat").addEventListener("change", paint);

  $("#h-proj").addEventListener("submit", (e) => {
    e.preventDefault(); const f = e.target, all = S.get("phases", SEED_PHASES);
    all.push({ id: "p" + Date.now().toString(36), title: f.title.value.trim(), room: f.room.value, status: "not-started", summary: "", tasks: [], budget: +f.budget.value || null, due: f.due.value || "" });
    S.set("phases", all);
    if (window.PB && f.due.value) PB.deadlines.publish({ title: "Hearth: " + f.title.value.trim(), date: f.due.value, source: "hearth", kind: "project", ref: all[all.length - 1].id });
    f.reset(); toast("Project added: add its steps on the card"); paint();
  });
  $("#h-req-form").addEventListener("submit", (e) => {
    e.preventDefault(); const f = e.target;
    S.add("requests", { title: f.title.value.trim(), phase: +f.phase.value, room: f.room.value, logged: day(), status: "open", answer: "" });
    f.reset(); toast("Field request logged"); paint();
  });
  $("#h-room").addEventListener("submit", (e) => {
    e.preventDefault(); const f = e.target;
    S.add("rooms", { name: f.name.value.trim(), type: f.type.value, floor: f.floor.value === "" ? 1 : +f.floor.value, w: +f.w.value || null, l: +f.l.value || null, notes: "" });
    f.reset(); toast("Room added"); paint();
  });
  $("#h-asset").addEventListener("submit", (e) => {
    e.preventDefault(); const f = e.target;
    const num = (v) => (v === "" ? null : +v);
    const a = S.add("assets", { name: f.name.value.trim(), kind: f.kind.value, category: f.category.value, room: f.room.value, model: f.model.value.trim(), serial: f.serial.value.trim(), purchased: f.purchased.value, paid: num(f.paid.value), value: num(f.value.value), market: num(f.market.value), warranty: f.warranty.value, receipt: f.receipt.value.trim() });
    const aRef = hRef("asset", a.id);
    if (window.PB && a.warranty) PB.deadlines.publish({ title: "Warranty ends: " + a.name, date: a.warranty, source: "hearth-warranty", kind: "warranty", ref: aRef });
    let from = "";
    if (f.dataset.phase && window.PLinks && window.PRec) {
      const ph = S.get("phases", SEED_PHASES).find((x) => String(x.id) === f.dataset.phase);
      PLinks.linkRefs(aRef, hRef("phase", f.dataset.phase), { kind: "built-in", label: a.name, basis: "structural" });
      from = ph ? `, linked to ${ph.title.replace(/^Phase \d+ · /, "")}` : "";
    }
    delete f.dataset.phase; const note = $("#h-asset-from"); if (note) note.remove();
    f.reset(); toast("Item added" + from); paint();
    const row = [...document.querySelectorAll("[data-rec]")].find((n) => n.dataset.rec === aRef); if (row && PK.reveal) PK.reveal(row);
  });

  $("#export").onclick = () => { const d = S.dump(); d.data["deck.stages.v1"] = deckState(); download(`hearth_${day()}.json`, d); };
  $("#import").onclick = async () => {
    const f = await pickFile(); if (!f) return;
    try {
      const obj = JSON.parse(await f.text());
      const deck = obj && obj.data && obj.data["deck.stages.v1"];
      if (deck) { delete obj.data["deck.stages.v1"]; saveDeck({ ...deckState(), ...deck }); }
      S.load(obj); toast("Imported"); paint();
    } catch (e) { toast(e.message); }
  };

  if (window.PB) for (const a of S.list("assets")) {
    if (!a.warranty) continue;
    const ref = hRef("asset", a.id), list = PB.deadlines.list();
    if (list.some((r) => r.source === "hearth" && r.ref === a.id)) PB.deadlines.unpublish("hearth", a.id);
    if (!list.some((r) => r.source === "hearth-warranty" && r.ref === ref)) PB.deadlines.publish({ title: "Warranty ends: " + a.name, date: a.warranty, source: "hearth-warranty", kind: "warranty", ref });
  }

  tabs(app, () => requestAnimationFrame(paint));
  paint();

  /* Opened at a record ("#rec=hearth/asset/<id>", a phase or a material, from a link or a deadline): show it. */
  function openRec() {
    const m = /[#&]rec=([^&]+)/.exec(location.hash); if (!m || !window.PRec) return;
    const want = decodeURIComponent(m[1]), q = PRec.parse(want); if (!q || q.pillar !== "hearth") return;
    const norm = q.collection === "phase" && /^phase-/.test(q.id) ? PRec.ref("hearth", "phase", q.id.slice(6)) : want;
    if (q.collection === "asset" && !invAll) { invAll = true; paintInventory(); }
    const node = [...document.querySelectorAll("[data-rec]")].find((n) => n.dataset.rec === norm);
    if (node && PK.reveal) PK.reveal(node); else if (!node) toast("That record is not on this device");
    /* the painting and its shelves above can settle a moment later and push the record off the screen: bring it back (22 Dec 2026) */
    if (node && PK.reveal) for (const ms of [600, 1400]) setTimeout(() => { const r = node.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) PK.reveal(node); }, ms);
  }
  // after the page has loaded, so late images cannot shift the record out of view or outlast its mark
  // a place page (the painting, its card and shelves above the tools) settles for a moment longer before the record is shown
  const recWait = document.body && document.body.dataset && "place" in document.body.dataset ? 900 : 120;
  if (document.readyState === "complete") setTimeout(openRec, recWait); else window.addEventListener("load", () => setTimeout(openRec, recWait), { once: true });
  window.addEventListener("hashchange", openRec);
})();
