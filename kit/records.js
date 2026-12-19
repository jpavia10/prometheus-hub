/* Record references for every pillar (Claude, 10 Dec 2026; contract: docs/architecture/RECORDS.md).

   A record is named by where it lives, never by its title, its place in a list or its date:
     "<pillar>/<collection>/<id>"        e.g. "garage/service/mxk2a9q1b3c"   (each part URI-encoded)
     "<pillar>/<collection>/<id>@<rev>"  a named revision, where the collection keeps one (optional)
   The collections are the `records` each pillar declares in its own pillar.json; the map at the bottom of this file is generated
   from those manifests by tools/registry/records_map.py (CI runs it with --check), so the hub never carries its own copy of a
   pillar's storage layout. Resolving reads the owning pillar's store at the moment it is asked and copies nothing anywhere.

   PRec.ref(pillar, collection, id[, rev])  -> "garage/service/abc"
   PRec.parse(ref)                          -> { pillar, collection, id, rev } | null
   PRec.collection(pillar, collection)      -> the declared collection (key, title, status rule, storage, visibility) | null
   PRec.resolve(ref)                        -> { ref, pillar, collection, id, title, status, found, sourceKey, visibility, route }
   PRec.find(pillar, id)                    -> the same, for an old reference that names only the pillar (first collection holding the id)
   PRec.visibility(refOrPillar)             -> "standard" | "private"   (private records stay out of shared search and AI context packets)
   PRec.basisOk(b), PRec.BASES              the kinds of relationship a link may claim (see RECORDS.md section 3) */
(function () {
  "use strict";
  var G = typeof globalThis !== "undefined" ? globalThis : window;
  var FOUNDRY_STAGES = ["Drawing board", "Research", "Design", "Prototype", "Test", "Built"];
  var BASES = ["user", "source", "structural", "calculated", "ai-proposed", "proximity", "causal", "disputed"];

  function store() { try { return G.localStorage || null; } catch (_) { return null; } }
  function readJSON(key) {
    var s = store(); if (!s) return null;
    try { var raw = s.getItem(key); return raw == null ? null : JSON.parse(raw); } catch (_) { return null; }
  }
  function map() { return G.PK_RECORDS || { pillars: {} }; }
  function enc(x) { return encodeURIComponent(String(x)); }
  function dec(x) { try { return decodeURIComponent(x); } catch (_) { return null; } }

  function ref(pillar, collection, id, rev) {
    if (!pillar || !collection || id == null || String(id) === "") throw new Error("a record reference needs pillar, collection and id");
    return enc(String(pillar).toLowerCase()) + "/" + enc(collection) + "/" + enc(id) + (rev != null && rev !== "" ? "@" + enc(rev) : "");
  }
  function parse(r) {
    if (typeof r !== "string") return null;
    var m = /^([a-z0-9-]+)\/([A-Za-z0-9%._-]+)\/([^@\/]+)(?:@([^@\/]+))?$/.exec(r.trim());
    if (!m) return null;
    var c = dec(m[2]), id = dec(m[3]), rev = m[4] != null ? dec(m[4]) : null;
    if (c == null || id == null || id === "" || (m[4] != null && rev == null)) return null;
    return { pillar: m[1], collection: c, id: id, rev: rev };
  }
  function pillarDecl(p) { return map().pillars[String(p || "").toLowerCase()] || null; }
  function collection(p, c) { var d = pillarDecl(p); return d && d.collections[c] ? d.collections[c] : null; }

  /* The rows of one collection, as this device holds them. A map (an object keyed by id) comes back as rows with that id;
     Argus photos live in IndexedDB, so only the saved copy the backup keeps is readable here; a seed list declared by the pillar
     stands in until the pillar has written its own copy; a "static" collection is a read-only dataset the page has loaded (a window
     global such as PK_HISTORY.entries), resolvable only where that script is on the page. */
  function rows(decl) {
    var v;
    if (decl.storage === "idb") v = decl.mirror ? readJSON(decl.mirror) : null;
    else if (decl.storage === "static") v = null;                                // a read-only dataset shipped with the pillar
    else v = readJSON(decl.key);
    if (v == null && decl.seed) { var g = String(decl.seed).split(".").reduce(function (o, k) { return o == null ? o : o[k]; }, G); if (Array.isArray(g)) v = g; }
    if (Array.isArray(v)) return v.filter(function (x) { return x && typeof x === "object"; });
    if (v && typeof v === "object" && decl.storage === "map") return Object.keys(v).map(function (k) { var x = v[k]; return x && typeof x === "object" ? Object.assign({ id: k }, x) : { id: k, value: x }; });
    return [];
  }
  function matches(decl, rec, id) {
    var rid = String(rec.id);
    return rid === id || (decl.idPrefix ? decl.idPrefix + rid === id : false);
  }
  function titleOf(decl, rec) {
    var fields = [decl.title].concat(decl.titleAlt || [], ["title", "name"]);
    for (var i = 0; i < fields.length; i++) { var v = rec[fields[i]]; if (v != null && String(v).trim() !== "") return String(v); }
    return "";
  }
  function today() { var d = new Date(), p = function (n) { return String(n).padStart(2, "0"); }; return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); }
  function docDue(doc) {
    if (doc.status) return String(doc.status);
    if (!doc.due) return "filed";
    var days = Math.round((new Date(doc.due + "T12:00:00") - new Date(today() + "T12:00:00")) / 864e5);
    if (isNaN(days)) return "filed";
    if (days < 0) return "overdue";
    if (doc.category === "school" && days <= 7) return "urgent";
    return days <= 30 ? "soon" : "active";
  }
  function statusOf(decl, rec) {
    var rule = decl.status, dflt = decl.statusDefault;
    if (rule === "archived-flag") return rec.archived ? "archived" : "active";
    if (rule === "foundry-stage") return typeof rec.stage === "number" && FOUNDRY_STAGES[rec.stage] ? FOUNDRY_STAGES[rec.stage] : String(rec.status || "active");
    if (rule === "doc-due") return docDue(rec);
    if (rule === "interval") {
      if (rec.status) return String(rec.status);
      var parts = [rec.miles ? rec.miles + " mi" : "", rec.months ? rec.months + " mo" : ""].filter(Boolean);
      return parts.length ? parts.join(" / ") : "scheduled";
    }
    if (rule === "done-flag") return rec.done ? "done" : "open";
    if (rule === "done-date") return rec.status ? String(rec.status) : rec.done ? "done" : "active";
    var v = rule ? rec[rule] : null;
    if (v != null && String(v) !== "") return String(v);
    if (rec.status != null && String(rec.status) !== "") return String(rec.status);
    return dflt || (rec.done ? "done" : "active");
  }
  function describe(p, c, decl, id, rec, rev) {
    var pd = pillarDecl(p);
    var out = { ref: ref(p, c, id, rev), pillar: p, collection: c, id: id, rev: rev || null, sourceKey: decl.key,
      visibility: decl.visibility || (pd && pd.visibility) || "standard", route: pd ? pd.route : "" };
    if (!rec) { out.title = null; out.status = "missing"; out.found = false; return out; }
    out.title = titleOf(decl, rec); out.status = statusOf(decl, rec); out.found = true;
    if (decl.storage === "idb") out.copy = "the backup's saved copy";
    return out;
  }
  function resolve(r) {
    var q = typeof r === "string" ? parse(r) : r;
    if (!q) return { ref: String(r), found: false, status: "not a record reference", title: null };
    var decl = collection(q.pillar, q.collection);
    if (!decl) return { ref: typeof r === "string" ? r : "", pillar: q.pillar, collection: q.collection, id: q.id, found: false, status: "unknown collection", title: null };
    var id = String(q.id), rec = rows(decl).filter(function (x) { return matches(decl, x, id); })[0] || null;
    return describe(q.pillar, q.collection, decl, id, rec, q.rev);
  }
  function find(p, id) {
    var pd = pillarDecl(p); id = String(id == null ? "" : id).trim(); p = String(p || "").toLowerCase();
    if (!pd) return { pillar: p, id: id, found: false, status: "missing", title: null, sourceKey: "" };
    var names = Object.keys(pd.collections), first = null;
    for (var i = 0; i < names.length; i++) {
      var decl = pd.collections[names[i]]; if (!first) first = names[i];
      var rec = rows(decl).filter(function (x) { return matches(decl, x, id); })[0];
      if (rec) return describe(p, names[i], decl, id, rec, null);
    }
    return first ? describe(p, first, pd.collections[first], id || "?", null, null) : { pillar: p, id: id, found: false, status: "missing", title: null, sourceKey: "" };
  }
  function visibility(x) {
    var q = typeof x === "string" && x.indexOf("/") > 0 ? parse(x) : null;
    if (q) { var d = collection(q.pillar, q.collection); if (d && d.visibility) return d.visibility; return (pillarDecl(q.pillar) || {}).visibility || "standard"; }
    return (pillarDecl(x) || {}).visibility || "standard";
  }

  G.PRec = { ref: ref, parse: parse, collection: collection, resolve: resolve, find: find, visibility: visibility, rows: function (p, c) { var d = collection(p, c); return d ? rows(d) : []; },
    BASES: BASES, basisOk: function (b) { return BASES.indexOf(b) >= 0; } };
})();

/* BEGIN GENERATED MAP: tools/registry/records_map.py from pillars.json and pillars/<id>/pillar.json. Do not edit by hand. */
(function (G) { G.PK_RECORDS = {"v":1,"pillars":{"kairos":{"route":"pillars/kairos/","visibility":"standard","collections":{"event":{"key":"prometheus.kairos.events","title":"title","visibility":"private","kind":"event"},"focus":{"key":"prometheus.kairos.focus","title":"date","visibility":"private","kind":"focus session"}}},"hearth":{"route":"pillars/hearth/","visibility":"standard","collections":{"material":{"key":"prometheus.hearth.materials","title":"title","titleAlt":["name"],"status":"status","statusDefault":"planned","kind":"material"},"phase":{"key":"prometheus.hearth.phases","title":"title","status":"status","statusDefault":"not-started","idPrefix":"phase-","kind":"renovation phase"},"asset":{"key":"prometheus.hearth.assets","title":"name","kind":"item"},"project":{"key":"prometheus.hearth.projects","title":"title","status":"done-date","kind":"renovation"},"room":{"key":"prometheus.hearth.rooms","title":"name","kind":"room"},"request":{"key":"prometheus.hearth.requests","title":"title","status":"status","kind":"contractor question"}}},"garage":{"route":"pillars/garage/","visibility":"standard","collections":{"schedule":{"key":"prometheus.garage.services","title":"name","titleAlt":["item"],"status":"interval","kind":"service interval"},"service":{"key":"prometheus.garage.history","title":"service","kind":"service done"},"fill":{"key":"prometheus.garage.fuel","title":"date","kind":"fuel fill"},"paperwork":{"key":"prometheus.garage.paperwork","title":"title","kind":"paperwork"},"mt07-schedule":{"key":"prometheus.garage.mt07.services","title":"name","titleAlt":["item"],"status":"interval","kind":"MT-07 service interval"},"mt07-service":{"key":"prometheus.garage.mt07.history","title":"service","kind":"MT-07 service done"},"mt07-fill":{"key":"prometheus.garage.mt07.fuel","title":"date","kind":"MT-07 fuel fill"},"mt07-paperwork":{"key":"prometheus.garage.mt07.paperwork","title":"title","kind":"MT-07 paperwork"}}},"apollo":{"route":"pillars/apollo/","visibility":"standard","collections":{"day":{"key":"prometheus.apollo.days","title":"date","storage":"map","visibility":"private","kind":"day-log"},"meal":{"key":"prometheus.apollo.meals","title":"date","visibility":"private","kind":"meal"}}},"selling":{"route":"pillars/selling/","visibility":"standard","collections":{"listing":{"key":"prometheus.selling.items","title":"title","status":"stage","kind":"listing"},"supply":{"key":"prometheus.selling.supplies","title":"name","kind":"shipping supply"}}},"records":{"route":"pillars/records/","visibility":"standard","collections":{"doc":{"key":"prometheus.records.docs","title":"title","status":"doc-due","kind":"record"}}},"icarus":{"route":"pillars/icarus/","visibility":"private","collections":{"trade":{"key":"prometheus.icarus.trades","title":"sym","kind":"trade"},"rule":{"key":"prometheus.icarus.rules","title":"text","kind":"rule"}}},"hermes":{"route":"pillars/hermes/","visibility":"private","collections":{"mail":{"key":"prometheus.hermes.mail","title":"about","titleAlt":["from"],"kind":"mail"}}},"piano":{"route":"pillars/piano/","visibility":"standard","collections":{"session":{"key":"prometheus.piano.sessions","title":"focus","titleAlt":["date"],"kind":"practice session"}}},"bastion":{"route":"pillars/bastion/","visibility":"standard","collections":{"item":{"key":"prometheus.bastion.items","title":"name","kind":"gear"}}},"athenaeum":{"route":"pillars/athenaeum/","visibility":"standard","collections":{"idea":{"key":"prometheus.athenaeum.ideas","title":"title","status":"archived-flag","seed":"ATHENAEUM_IDEAS","visibility":"private","kind":"idea"},"shelf":{"key":"prometheus.athenaeum.shelf","title":"title","status":"status","kind":"shelf entry"},"curated":{"key":"static:pillars/athenaeum/data/ideas-curated.js","title":"title","storage":"static","seed":"ATHENAEUM_CURATED","kind":"curated idea"},"history":{"key":"static:pillars/athenaeum/data/world-history.js","title":"title","storage":"static","seed":"PK_HISTORY.entries","kind":"history entry"},"review":{"key":"prometheus.athenaeum.reviews","title":"relation","status":"status","visibility":"private","kind":"route decision"},"thread":{"key":"static:pillars/athenaeum/data/threads.json","title":"title","storage":"static","kind":"idea thread"}}},"odyssey":{"route":"pillars/odyssey/","visibility":"standard","collections":{"trip":{"key":"prometheus.odyssey.trips","title":"name","kind":"trip"}}},"privacy":{"route":"pillars/privacy/","visibility":"private","collections":{"broker":{"key":"prometheus.privacy.brokers","title":"name","status":"state","kind":"broker"},"account":{"key":"prometheus.privacy.accounts","title":"service","titleAlt":["site"],"kind":"account"}}},"argus":{"route":"pillars/argus/","visibility":"standard","collections":{"photo":{"key":"idb:prometheus-argus/photos","title":"caption","titleAlt":["name","id"],"storage":"idb","mirror":"prometheus.argus.idbMeta","kind":"photo"},"batch":{"key":"prometheus.argus.batches","title":"date","kind":"review-batch"}}},"games":{"route":"pillars/games/","visibility":"standard","collections":{"note":{"key":"prometheus.games.backlog","title":"title","kind":"game-note"}}},"forge":{"route":"pillars/forge/","visibility":"standard","collections":{"assignment":{"key":"prometheus.forge.assignments","title":"title","status":"state","statusDefault":"out","kind":"assignment"}}},"foundry":{"route":"pillars/foundry/","visibility":"standard","collections":{"project":{"key":"prometheus.foundry.projects","title":"title","status":"foundry-stage","kind":"build"}}},"observatory":{"route":"pillars/observatory/","visibility":"standard","collections":{"note":{"key":"prometheus.observatory.notes","title":"text","kind":"observation"},"subject":{"key":"prometheus.observatory.subjects","title":"name","kind":"subject"}}},"kin":{"route":"pillars/kin/","visibility":"private","collections":{"item":{"key":"prometheus.kin.items","title":"title","kind":"family date"},"person":{"key":"prometheus.kin.people","title":"name","kind":"household member"},"testimony":{"key":"prometheus.kin.testimony","title":"words","titleAlt":["who"],"kind":"what a relative said"},"search":{"key":"prometheus.kin.searches","title":"terms","status":"result","kind":"research search"},"question":{"key":"static:pillars/kin/lineage/data.js","title":"q","storage":"static","seed":"KIN_LINEAGE.questions","kind":"research question"},"hypothesis":{"key":"static:pillars/kin/lineage/data.js","title":"text","storage":"static","seed":"KIN_LINEAGE.hypotheses","kind":"hypothesis"},"source":{"key":"static:pillars/kin/lineage/data.js","title":"short","storage":"static","seed":"KIN_LINEAGE.sources","kind":"source"},"conflict":{"key":"static:pillars/kin/lineage/data.js","title":"q","status":"status","storage":"static","seed":"KIN_LINEAGE.conflicts","kind":"weighed conflict"}}},"aether":{"route":"pillars/aether/","visibility":"standard","collections":{"outage":{"key":"prometheus.aether.outages","title":"cause","titleAlt":["note"],"kind":"outage"},"alert":{"key":"prometheus.aether.alerts","title":"corridor","status":"status","kind":"pass alert"}}},"polis":{"route":"pillars/polis/","visibility":"standard","collections":{"watch":{"key":"prometheus.polis.watches","title":"title","status":"status","kind":"watch"},"note":{"key":"prometheus.polis.notes","title":"topic","kind":"civic note"}}},"mythos":{"route":"pillars/mythos/","visibility":"standard","collections":{"entry":{"key":"prometheus.mythos.entries","title":"title","kind":"lore"},"beat":{"key":"prometheus.mythos.beats","title":"title","kind":"story beat"},"motif":{"key":"prometheus.mythos.motifs","title":"key","kind":"motif"}}},"continuity":{"route":"pillars/continuity/","visibility":"private","collections":{"section":{"key":"prometheus.continuity.sections","title":"name","status":"status","kind":"binder"}}},"atlas":{"route":"pillars/atlas/","visibility":"private","collections":{"stub":{"key":"prometheus.atlas.stubs","title":"date","kind":"pay stub"},"date":{"key":"prometheus.atlas.dates","title":"title","kind":"work date"}}},"aegis":{"route":"pillars/aegis/","visibility":"private","collections":{"policy":{"key":"prometheus.aegis.policies","title":"carrier","kind":"policy"},"claim":{"key":"prometheus.aegis.claims","title":"what","status":"status","kind":"claim"}}},"quartermaster":{"route":"pillars/quartermaster/","visibility":"private","collections":{"stop":{"key":"prometheus.quartermaster.stops","title":"item","status":"done-flag","kind":"valley stop"},"stock":{"key":"prometheus.quartermaster.stock","title":"name","kind":"consumable"},"run":{"key":"prometheus.quartermaster.runs","title":"corridor","kind":"valley run"}}},"calliope":{"route":"pillars/calliope/","visibility":"private","collections":{"text":{"key":"prometheus.calliope.shelf","title":"title","kind":"text on the desk"},"mark":{"key":"prometheus.calliope.marks","title":"quote","kind":"marked passage"}}},"iris":{"route":"pillars/iris/","visibility":"private","collections":{"decision":{"key":"prometheus.iris.decisions","title":"title","kind":"version decision"}}},"academia":{"route":"pillars/academia/","visibility":"private","collections":{"exercise":{"key":"prometheus.academia.exercises","title":"title","kind":"practice exercise"}}},"archimedes":{"route":"pillars/archimedes/","visibility":"standard","collections":{"trial":{"key":"prometheus.archimedes.trials","title":"label","kind":"model trial"}}},"elysium":{"route":"pillars/elysium/","visibility":"standard","collections":{"place":{"key":"prometheus.elysium.places","title":"name","kind":"kept quiet place"}}},"dionysia":{"route":"pillars/dionysia/","visibility":"private","collections":{"clip":{"key":"prometheus.dionysia.clips","title":"title","kind":"clip in the program"}}},"orpheus":{"route":"pillars/orpheus/","visibility":"private","collections":{"track":{"key":"prometheus.orpheus.tracks","title":"title","kind":"track in the queue"}}},"aesthetica":{"route":"pillars/aesthetica/","visibility":"private","collections":{"work":{"key":"prometheus.aesthetica.works","title":"title","kind":"work in the collection"},"exhibition":{"key":"prometheus.aesthetica.rooms","title":"title","kind":"exhibition"}}},"daedalus":{"route":"pillars/daedalus/","visibility":"private","collections":{"device":{"key":"prometheus.daedalus.devices","title":"name","kind":"device"},"service":{"key":"prometheus.daedalus.events","title":"what","kind":"device service"}}},"ambrosia":{"route":"pillars/ambrosia/","visibility":"private","collections":{"recipe":{"key":"prometheus.ambrosia.recipes","title":"title","kind":"recipe"}}},"demeter":{"route":"pillars/demeter/","visibility":"private","collections":{"bed":{"key":"prometheus.demeter.beds","title":"name","kind":"garden bed"},"planting":{"key":"prometheus.demeter.plantings","title":"plant","kind":"planting"},"care":{"key":"prometheus.demeter.care","title":"type","kind":"garden care"}}},"artemis":{"route":"pillars/artemis/","visibility":"private","collections":{"companion":{"key":"prometheus.artemis.companions","title":"name","kind":"companion"},"care":{"key":"prometheus.artemis.care","title":"type","kind":"companion care"}}},"chronicle":{"route":"pillars/chronicle/","visibility":"private","collections":{"memory":{"key":"prometheus.chronicle.memories","title":"title","visibility":"private","kind":"memory"}}}}}; })(typeof globalThis !== "undefined" ? globalThis : window);
/* END GENERATED MAP */
