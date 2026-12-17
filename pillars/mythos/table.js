/* Mythos · the Living Table (V4.1 31-MYTHOS-08, with the 31-MYTHOS-01 world editor), grown toward the flagship.
   A phone-first play surface over table-engine.js: one story column with a persistent action bar on the phone, the world in
   a sheet and the map and timeline in a second sheet; on a wide screen worlds, story and world side by side, and on an
   ultrawide the map and timeline as a fourth column. The scene shows where the party is, its paths, the cast and the quests;
   the world's own events arrive as cards with their choices. Every turn is previewed with the world's answer (its rules,
   quests and events), then confirmed; the page only ever shows the last saved revision. Past revisions can be inspected
   and branched into new worlds. Light, weather, flourishes and sound come only from cues present() picks out of the
   capability registry (table-stage.js carries them out). Offline and deterministic: no network, no model, no account.
   All user text is set with textContent. Mounted into #my-pane-table, which app.js shows as the "Living Table" tab (#table). */
(function () {
  "use strict";
  const E = window.MYTHOS_WORLD, pane = document.getElementById("my-pane-table");
  if (!E || !pane) return;
  let store;
  try { store = E.createStore(window.localStorage); } catch (_) { store = null; }
  /* A full-deck restore can put back the saved worlds without the save ledger's last mark; a fresh page load takes them as current. */
  if (store && store.adopt) store.adopt().catch(() => {});

  /* ---------- tiny DOM helpers ---------- */
  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) n.append(c.nodeType ? c : document.createTextNode(String(c)));
    return n;
  }
  const $ = (s, r = pane) => r.querySelector(s);
  const show = (v) => (typeof v === "boolean" ? (v ? "Yes" : "No") : String(v));
  const narrow = () => window.matchMedia("(max-width: 899px)").matches;
  const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- state: `world` is always the last saved revision ---------- */
  let recapOn = true, world = null, proposal = null, creating = false, failed = null, sheet = false, atlas = false, busy = false, pastRev = null;
  /* the storyteller: tale is what it said about the proposal on show (source, why, notes, its own cues); telling is a
     model answer still on its way, which Stop, Cancel, a new world or a new turn all set aside */
  let tale = null, teller = "loom", telling = null, devStatus = "absent";
  const REG = window.MYTHOS_CAPABILITIES || null, ST = window.MYTHOS_STAGE || null, TL = window.MYTHOS_TELLER || null, GN = window.MYTHOS_GENESIS || null;
  let cues = { cues: [], dropped: [] };

  /* ---------- skeleton (no user data in these strings) ---------- */
  pane.innerHTML = `
  <div class="lt" data-mode="empty">
    <div class="lt-backdrop" aria-hidden="true"><i class="lt-art"></i><i class="lt-scenery"></i><i class="lt-glow"></i><i class="lt-mist"></i><i class="lt-flame"></i><canvas class="lt-sky"></canvas></div>
    <div class="lt-banner" role="status" aria-live="polite" hidden></div>
    <i class="lt-ripple" aria-hidden="true"></i>
    <aside class="lt-nav" aria-label="Worlds on this device">
      <h2 class="lt-h">Worlds</h2>
      <ul class="lt-worlds"></ul>
      <button class="btn quiet small lt-new" type="button" data-act="new">New blank world</button>
      <details class="lt-help">
        <summary>How to write a turn</summary>
        <p>Write what happens. Separate changes with a semicolon. Everything else is the story.</p>
        <ul>
          <li><code>Torches -1</code> or <code>gain 2 Gold</code></li>
          <li><code>Weather = Fog</code> or <code>set Place to the Chapel</code></li>
          <li><code>toggle Bell rung</code></li>
          <li><code>go to the Drowned Chapel</code> (a place, or a place field)</li>
          <li><code>fact: The tide answers lies</code></li>
          <li><code>roll d20+2 vs 12 then Gold +5 else Health -2</code></li>
          <li><code>Mara Wits +1</code> or <code>Mara and Ilo Trust -1</code> (stats and bonds)</li>
          <li><code>check Wits vs 12 then Food +1 else Hull -1</code> (the party's best, or <code>with Mara</code>)</li>
          <li><code>choose 2</code> answers the event on the table</li>
        </ul>
        <p>You see the result, and how the world answers, before anything is saved. Dice are fixed per turn, so cancelling won't reroll.</p>
      </details>
    </aside>
    <section class="lt-story" aria-label="The story">
      <header class="lt-head">
        <p class="lt-kicker"></p>
        <h2 class="lt-title"></h2>
        <p class="lt-premise"></p>
        <p class="lt-origin" hidden></p>
        <div class="lt-meta">
          <span class="lt-save" role="status" aria-live="polite"></span>
          <span class="lt-metabtns">
            <button class="lt-pill lt-sound" type="button" data-act="sound" aria-pressed="false">Sound off</button>
            <button class="lt-pill lt-atlas-btn" type="button" data-act="atlas" aria-haspopup="dialog" aria-expanded="false">Map &amp; history</button>
            <button class="lt-pill lt-world-btn" type="button" data-act="sheet" aria-haspopup="dialog" aria-expanded="false">World</button>
          </span>
        </div>
      </header>
      <div class="lt-alert" role="alert" hidden></div>
      <section class="lt-recap" aria-label="Last time" hidden></section>
      <div class="lt-create" hidden></div>
      <section class="lt-scene" aria-label="The scene" hidden></section>
      <ol class="lt-chron" aria-label="Chronicle"></ol>
      <div class="lt-compose">
        <div class="lt-hudwrap" hidden></div>
        <div class="lt-event" role="group" hidden></div>
        <div class="lt-proposal" hidden></div>
        <div class="lt-chips" role="group" aria-label="Quick changes"></div>
        <div class="lt-offers" role="group" aria-label="The storyteller suggests" hidden></div>
        <div class="lt-teller" hidden>
          <div class="lt-tellbar" role="group" aria-label="Storyteller"><span class="lt-tellname">Storyteller</span></div>
          <div class="lt-tellwork" hidden></div>
        </div>
        <div class="lt-draft" role="group" aria-label="Draft from a source" hidden></div>
        <form class="lt-form" novalidate>
          <label class="lt-sr" for="lt-action">What happens next?</label>
          <textarea id="lt-action" class="lt-input" rows="1" maxlength="1000" placeholder="What happens next?" autocomplete="off" enterkeyhint="go"></textarea>
          <div class="lt-acts">
            <button class="btn quiet small lt-undo" type="button" data-act="undo">Undo</button>
            <button class="btn quiet lt-tell" type="button" data-act="tell" hidden>Tell it</button>
            <button class="btn lt-go" type="submit">Preview</button>
          </div>
        </form>
      </div>
    </section>
    <div class="lt-scrim" data-act="close" hidden></div>
    <aside class="lt-inspect" aria-label="World state" tabindex="-1">
      <div class="lt-sheet-top"><h2 class="lt-h">The world</h2><button class="btn quiet small lt-close" type="button" data-act="close">Close</button></div>
      <section class="lt-sec"><h3 class="lt-h3">State</h3><ul class="lt-fields"></ul><p class="lt-none lt-fields-none">No fields yet. Add one below.</p></section>
      <section class="lt-sec lt-r2 lt-sec-places"><h3 class="lt-h3">Places</h3><ul class="lt-items lt-places"></ul></section>
      <section class="lt-sec"><h3 class="lt-h3">Cast</h3><ul class="lt-cast"></ul></section>
      <section class="lt-sec lt-r2 lt-sec-rels"><h3 class="lt-h3">Bonds</h3><ul class="lt-items lt-rels"></ul></section>
      <section class="lt-sec lt-r2 lt-sec-items"><h3 class="lt-h3">Items</h3><ul class="lt-items lt-itemlist"></ul></section>
      <section class="lt-sec lt-r2 lt-sec-codex"><h3 class="lt-h3">Codex</h3><ul class="lt-items lt-kinds"></ul><ul class="lt-items lt-codex"></ul></section>
      <section class="lt-sec lt-r2 lt-sec-agendas"><h3 class="lt-h3">Meanwhile</h3><ul class="lt-items lt-agendas"></ul></section>
      <section class="lt-sec lt-r2 lt-sec-motives"><h3 class="lt-h3">Motives</h3><ul class="lt-items lt-motivelist"></ul></section>
      <section class="lt-sec lt-r2 lt-sec-quests"><h3 class="lt-h3">Quests</h3><ul class="lt-items lt-quests"></ul></section>
      <section class="lt-sec lt-r2 lt-sec-knowledge"><h3 class="lt-h3">What can be learned</h3><ul class="lt-items lt-knowledge"></ul></section>
      <section class="lt-sec lt-r2 lt-sec-standings"><h3 class="lt-h3">Standing</h3><ul class="lt-items lt-standlist"></ul></section>
      <section class="lt-sec lt-r2 lt-sec-trade"><h3 class="lt-h3">Trade</h3><ul class="lt-items lt-marketlist"></ul></section>
      <section class="lt-sec lt-r2 lt-sec-since"><h3 class="lt-h3">Turns since</h3><ul class="lt-items lt-since"></ul></section>
      <section class="lt-sec lt-r2 lt-sec-env"><h3 class="lt-h3">Environment</h3><ul class="lt-items lt-tracks"></ul></section>
      <section class="lt-sec lt-r2 lt-sec-promises"><h3 class="lt-h3">Promises</h3><ul class="lt-items lt-promisekinds"></ul><ul class="lt-items lt-vowlist"></ul></section>
      <section class="lt-sec lt-r2 lt-sec-laws"><h3 class="lt-h3">Laws and customs</h3><ul class="lt-items lt-lawlist"></ul></section>
      <section class="lt-sec lt-r2 lt-sec-rules"><h3 class="lt-h3">How the world answers</h3><ul class="lt-items lt-rules"></ul><ul class="lt-items lt-events"></ul></section>
      <section class="lt-sec"><h3 class="lt-h3">Facts</h3><ul class="lt-facts"></ul></section>
      <details class="lt-sec lt-define"><summary class="lt-h3">Add a field</summary><div class="lt-addfield"></div></details>
      <details class="lt-sec lt-define"><summary class="lt-h3">Add a character</summary>
        <form class="lt-addchar lt-grid" novalidate>
          <label>Name<input name="name" maxlength="80" required></label>
          <label class="wide">Facts, one per line<textarea name="facts" rows="2" maxlength="2000"></textarea></label>
          <button class="btn small" type="submit">Add character</button><p class="lt-err" role="alert"></p>
        </form>
      </details>
      <div class="lt-defs"></div>
      <details class="lt-sec lt-define lt-file"><summary class="lt-h3">This world</summary>
        <form class="lt-rename lt-grid" novalidate>
          <label class="wide">Name<input name="name" maxlength="160" required></label>
          <label class="wide">Premise<textarea name="premise" rows="2" maxlength="2000"></textarea></label>
          <button class="btn small" type="submit">Save name</button><p class="lt-err" role="alert"></p>
        </form>
        <div class="lt-filebtns">
          <button class="btn quiet small" type="button" data-act="export">Export world</button>
          <button class="btn quiet small" type="button" data-act="import">Import a world</button>
          <button class="btn quiet small lt-danger" type="button" data-act="delete">Delete world</button>
        </div>
      </details>
      <section class="lt-sec lt-sheet-worlds"><h3 class="lt-h3">Worlds on this device</h3><ul class="lt-worlds"></ul>
        <button class="btn quiet small" type="button" data-act="new">New blank world</button></section>
      <p class="lt-fine">Offline table. No account, no paid service, nothing leaves this browser. The world's own rules and events answer each turn, and you confirm everything before it's saved. Worlds stay separate from the canon above.</p>
    </aside>
    <aside class="lt-atlas" aria-label="Map and history" tabindex="-1">
      <div class="lt-sheet-top"><h2 class="lt-h">Map &amp; history</h2><button class="btn quiet small lt-close" type="button" data-act="close">Close</button></div>
      <section class="lt-sec lt-mapsec"><h3 class="lt-h3">The map</h3><div class="lt-map"></div><p class="lt-none lt-map-none">No places yet. Add them in the world panel.</p></section>
      <section class="lt-sec lt-timesec"><h3 class="lt-h3">Timeline</h3><div class="lt-scrub"></div><div class="lt-past" aria-live="polite"></div><ol class="lt-revs"></ol></section>
    </aside>
  </div>`;
  const root = $(".lt"), input = $("#lt-action"), chron = $(".lt-chron"), prop = $(".lt-proposal"), alertBox = $(".lt-alert");
  const evBox = $(".lt-event"), scene = $(".lt-scene");
  if (ST) ST.attach(root);

  /* ---------- names for what a change touched ---------- */
  const r2 = (w) => !!w && ["places", "charFields", "relations", "rules", "events", "quests", "items", "kinds", "entities", "agendas", "knowledge", "standings", "promiseKinds", "laws", "tracks", "motives"].some((k) => Array.isArray(w[k]) && w[k].length);
  const placeName = (id, w = world) => { const p = w && (w.places || []).find((x) => x.id === id); return p ? p.name : id; };
  const eventOf = (id, w = world) => (w && (w.events || []).find((x) => x.id === id)) || null;
  const charName = (id, w = world) => { const c = w && w.characters.find((x) => x.id === id); return c ? c.name : id; };
  /* R19 ripples: who holds a standing (a place or a codex entry), and its name as the world reads it ("Old Shrine standing") */
  const standerName = (id, w = world) => { const x = w && ((w.places || []).find((p) => p.id === id) || (w.entities || []).find((e) => e.id === id)); return x ? x.name : id; };
  const standingLabel = (sd, w = world) => `${standerName(sd.who, w)} ${sd.label || "standing"}`;
  function showVal(path, v) {
    if (path === "at") return v ? placeName(v) : "nowhere";
    if (path === "pending") return v ? (eventOf(v) || { title: v }).title : "answered";
    if (/^quest\./.test(path)) return v ? "done" : "open";
    if (/^opened\./.test(path)) return v ? "open" : "not yet";
    if (/^lost\./.test(path)) return v ? "lost" : "still possible";
    if (/^seen\./.test(path)) return v ? "happened" : "not yet";
    if (/^known\./.test(path)) return v ? "known" : "not yet";
    if (/^mind\./.test(path)) return v ? "knows" : "not yet"; /* R30 */
    if (/^motive\./.test(path)) return v ? "ended" : "open"; /* R31 */
    if (/^time\./.test(path)) return Number.isInteger(v) ? (v >= 1 ? `turn ${v}` : "before turn 1") : "not yet";
    if (/^rule\./.test(path)) return v ? "spent" : "ready";
    if (/^stock\./.test(path)) return Number.isInteger(v) ? `${v} left` : show(v);
    if (/^held\./.test(path)) return holderName(v);
    if (/^due\./.test(path)) { const m = /^(\d+):(.+)$/.exec(v || ""); return m ? `${m[2]} on turn ${m[1]}` : "settled"; }
    if (/^vow\./.test(path)) return vowWords(v);
    if (/^broke\./.test(path)) return Number.isInteger(v) ? (v >= 1 ? `broken on turn ${v}` : "broken before this branch") : "unbroken"; /* R26 */
    if (/^honoured\./.test(path)) return v ? "honoured" : "not yet";
    if (/^env\./.test(path)) return envWords(path, v);
    return show(v);
  }
  /* R27: a track's value as the engine records it ("night@3": the state and the turn it began), in words */
  function envWords(path, v, w = world) {
    const t = w && (w.tracks || []).find((x) => "env." + x.id === path), m = /^([a-z0-9-]+)@(-?\d+)$/.exec(v || ""), x = t && m && t.states.find((y) => y.id === m[1]);
    if (!x) return show(v);
    const n = Number(m[2]);
    return `${x.name}, ${n >= 1 ? "from turn " + n : "from the start"}`;
  }
  /* R24: a promise as the engine records it ("open|6|kind|by|to|condition|words"), in words */
  function vowWords(v) {
    const m = /^(open|kept|broken)(?:@(-?\d+))?\|(-?\d+)\|[^|]*\|[^|]*\|[^|]*\|[^|]*\|(.*)$/.exec(v || "");
    if (!m) return "not made";
    if (m[1] === "open") return `${m[4]}, by turn ${m[3]}`;
    const t = Number(m[2]);
    return `${m[1]} ${t >= 1 ? "on turn " + t : "before this branch"}`;
  }
  function holderName(v, w = world) {
    if (!v) return "the party";
    const c = w && w.characters.find((x) => x.id === v);
    if (c) return c.name;
    return "at " + placeName(v, w);
  }
  const statLine = (c, w = world) => (w.charFields || []).map((f) => `${f.label} ${show(c.stats ? c.stats[f.id] : "")}`).join(" · ");
  const actorOf = (id, w = world) => { const a = w.characters.find((c) => c.id === id) || (w.entities || []).find((e) => e.id === id); return a ? a.name : id; };
  const initial = (s) => (String(s || "").trim().match(/[\p{L}\p{N}]/u) || ["?"])[0].toUpperCase();
  /* a steady colour for a name, so a person's token looks the same every visit (no pictures, nothing fetched) */
  const hueOf = (s) => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.codePointAt(0)) % 360; return h; };
  const signed = (d) => (d > 0 ? "+" : "−") + String(Math.round(Math.abs(d) * 100) / 100);

  /* ---------- feeling a turn: what the last confirmed change moved, played once on the stage ----------
     A snapshot of the countable things is taken just before a change is saved; the next render compares it with the
     saved world and lets counters tick, meters fill or drain, bonds warm or cool and quests seal. Presentation only:
     nothing here is saved, and with reduced motion no snapshot is taken, so everything holds still. */
  let felt = null;
  const questOf = (w, q) => (E.questState ? E.questState(w, w, q) : ((w.marks || {}).done || []).includes(q.id) ? "done" : "open");
  function snapshot(w) {
    if (!w) return null;
    const v = {}, q = {};
    for (const f of w.fields) v["f." + f.id] = w.values[f.id];
    for (const c of w.characters) for (const f of w.charFields || []) v[`c.${c.id}.${f.id}`] = c.stats ? c.stats[f.id] : undefined;
    for (const r of w.relations || []) v["r." + r.id] = r.value;
    for (const x of w.items || []) v["i." + x.id] = x.qty;
    for (const e of w.entities || []) for (const k of Object.keys(e.values || {})) v[`e.${e.id}.${k}`] = e.values[k];
    for (const x of w.quests || []) q[x.id] = questOf(w, x);
    for (const sd of w.standings || []) v["s." + sd.id] = sd.value;
    for (const mk of w.markets || []) for (const g of mk.goods) if (typeof g.stock === "number") v["k." + g.id] = g.stock;
    const env = Object.fromEntries((w.tracks || []).map((t) => [t.id, t.state])); /* R27 */
    return { id: w.id, rev: w.rev, v, q, env, at: (w.marks || {}).at || "", k: ((w.marks || {}).known || []).slice(), p: { ...((w.marks || {}).vows || {}) }, l: { ...((w.marks || {}).broke || {}) } };
  }
  function feel() { felt = still() || !world ? null : snapshot(world); }
  /* the value a key had before the change, or null when it didn't move (or nothing is being felt) */
  function was(key, now) {
    if (!felt || !world || felt.id !== world.id || felt.rev === world.rev || !(key in felt.v)) return null;
    const b = felt.v[key];
    return b === now || b === undefined ? null : b;
  }
  /* a whole number counting from its old value to its new one */
  function tick(node, from, to) {
    if (!Number.isInteger(from) || !Number.isInteger(to) || from === to) return;
    const t0 = performance.now(), dur = Math.min(900, 260 + 60 * Math.abs(to - from));
    node.textContent = String(from);
    const f = (t) => { const k = Math.min(1, (t - t0) / dur); node.textContent = String(Math.round(from + (to - from) * k)); if (k < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }
  /* a floating +2 or −1 over a token, and a flash in the direction it moved */
  function flare(host, from, to) {
    if (typeof from !== "number" || typeof to !== "number" || from === to) return;
    host.classList.add(to > from ? "lt-gain" : "lt-loss");
    const d = el("i", { class: "lt-delta", "aria-hidden": "true", text: signed(to - from) });
    host.append(d);
    setTimeout(() => d.remove(), 1900);
  }
  /* a meter: pips when the range is short and whole, a bar otherwise. With `from`, the pips won or lost are marked and
     the bar slides from the old value to the new one. */
  function gauge(lo, hi, v, from, whole) {
    if (typeof lo !== "number" || typeof hi !== "number" || typeof v !== "number" || hi <= lo) return null;
    const base = lo < 0 && hi > 0 ? 0 : lo, span = hi - base;
    if (whole && span > 0 && span <= 12) {
      const on = Math.max(0, Math.min(span, v - base)), had = typeof from === "number" ? Math.max(0, Math.min(span, from - base)) : on;
      return el("span", { class: "lt-pips" + (v < base ? " lt-under" : ""), "aria-hidden": "true" }, ...Array.from({ length: span }, (_, i) =>
        el("i", { class: (i < on ? "on" : "") + (i >= had && i < on ? " lt-won" : i >= on && i < had ? " lt-lost" : ""), style: `--d:${Math.abs(i - Math.min(had, on)) * 70}ms` })));
    }
    const pct = (x) => Math.max(0, Math.min(100, ((x - lo) / (hi - lo)) * 100));
    const fill = el("i", { style: `width:${pct(typeof from === "number" ? from : v)}%` });
    if (typeof from === "number") requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = pct(v) + "%"; }));
    return el("span", { class: "lt-meter lt-gauge", "aria-hidden": "true" }, fill);
  }
  /* the limits of whatever a change path points at, for its meter */
  function rangeOf(path, w = world) {
    let m, f = null;
    if ((f = w.fields.find((x) => x.id === path))) return f.type === "int" || f.type === "number" ? { lo: f.min, hi: f.max, whole: f.type === "int" } : null;
    if ((m = /^char\.[^.]+\.(.+)$/.exec(path))) { f = (w.charFields || []).find((x) => x.id === m[1]); return f && f.type === "int" ? { lo: f.min, hi: f.max, whole: true } : null; }
    if ((m = /^stock\.(.+)$/.exec(path))) { for (const mk of w.markets || []) for (const g of mk.goods) if (g.id === m[1] && typeof g.max === "number") return { lo: 0, hi: g.max, whole: true }; return null; }
    if ((m = /^stand\.(.+)$/.exec(path))) { const sd = (w.standings || []).find((x) => x.id === m[1]); return sd && typeof sd.min === "number" && typeof sd.max === "number" ? { lo: sd.min, hi: sd.max, whole: false } : null; }
    if ((m = /^rel\.(.+)$/.exec(path))) { const r = (w.relations || []).find((x) => x.id === m[1]); return r ? { lo: typeof r.min === "number" ? r.min : -10, hi: typeof r.max === "number" ? r.max : 10, whole: true } : null; }
    if ((m = /^ent\.([^.]+)\.(.+)$/.exec(path))) {
      const e = (w.entities || []).find((x) => x.id === m[1]), k = e && (w.kinds || []).find((x) => x.id === e.kind);
      f = k && (k.fields || []).find((x) => x.id === m[2]);
      return f && f.type === "int" ? { lo: f.min, hi: f.max, whole: true } : null;
    }
    return null;
  }

  /* ---------- the creation form (MYTHOS-01) ---------- */
  function fieldRow(values = {}) {
    const type = el("select", { name: "type", "aria-label": "Type" },
      ...[["int", "Whole number"], ["number", "Number"], ["string", "Text"], ["boolean", "Yes / no"], ["enum", "Choice"]].map(([v, t]) => el("option", { value: v, text: t })));
    type.value = values.type || "int";
    const row = el("fieldset", { class: "lt-frow" },
      el("legend", { class: "lt-sr", text: "Field" }),
      el("label", null, "Label", el("input", { name: "label", maxlength: "40", placeholder: "Torches", value: values.label || "" })),
      el("label", null, "Type", type),
      el("label", null, "Starts at", el("input", { name: "default", maxlength: "500", placeholder: "3", value: values.default || "" })),
      el("label", { class: "lt-num" }, "Min", el("input", { name: "min", inputmode: "decimal", placeholder: "0", value: values.min || "" })),
      el("label", { class: "lt-num" }, "Max", el("input", { name: "max", inputmode: "decimal", placeholder: "none", value: values.max || "" })),
      el("label", { class: "lt-opt" }, "Options", el("input", { name: "options", maxlength: "600", placeholder: "Clear, Fog, Storm", value: values.options || "" })),
      el("button", { class: "btn quiet small lt-x", type: "button", "aria-label": "Remove this field", onclick: () => row.remove() }, "Remove"));
    const sync = () => { row.dataset.type = type.value; const d = row.querySelector('[name="default"]'); d.placeholder = { int: "3", number: "1.5", string: "The Salt Stair", boolean: "no", enum: "first option" }[type.value]; };
    type.addEventListener("change", sync); sync();
    return row;
  }
  const readRow = (r) => Object.fromEntries(["label", "type", "default", "min", "max", "options"].map((k) => [k, (r.querySelector(`[name="${k}"]`) || {}).value]));
  /* ---------- genesis: a world spoken into being one card at a time, from nothing ---------- */
  const gen = { step: 0, error: "", a: { name: "", truth: "", counts: "", place: { name: "", text: "", next: "" }, people: "", stats: "", law: { when: "", then: "" }, look: { palette: "", weather: "" } } };
  const sparkPick = (list, n) => { const out = [], pool = list.slice(); while (pool.length && out.length < n) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]); return out; };
  const sparkSeen = {};
  function sparks(key, n) { if (!sparkSeen[key]) sparkSeen[key] = sparkPick(GN.SPARKS[key], n); return sparkSeen[key]; }
  function genesisView() {
    const S = GN.STEPS, st = S[gen.step], a = gen.a;
    const fld = (attrs, val, onv) => { const n = el(attrs.rows ? "textarea" : "input", { ...attrs, class: "lt-g-in" + (attrs.class ? " " + attrs.class : ""), autocomplete: "off" }); n.value = val; n.addEventListener("input", () => { onv(n.value); live(); }); if (!attrs.rows) n.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); next(); } }); return n; };
    const chip = (label, fill) => el("button", { class: "lt-chip lt-spark", type: "button", onclick: () => { fill(); draw(); const f = $(".lt-genesis .lt-g-in"); if (f) f.focus({ preventScroll: true }); } }, label);
    const addLine = (cur, l) => (cur.trim() ? cur.replace(/\s*$/, "\n") : "") + l;
    const body = [];
    const preview = el("ul", { class: "lt-g-read", "aria-live": "polite" });
    function live() {
      const c = $(".lt-genesis .lt-cosmos");
      if (c) c.replaceWith(cosmosView());
      const nb = $(".lt-genesis .lt-g-next");
      if (nb && !st.required && st.id !== "void" && st.id !== "begin") nb.textContent = isEmpty(st.id) ? "Leave it out" : "Next";
      if (st.id !== "counts" && st.id !== "people") return;
      const src = st.id === "counts" ? a.counts : a.people;
      preview.replaceChildren(...src.split(/\n|;/).map((l) => l.trim()).filter(Boolean).slice(0, 24).map((l) => {
        if (st.id === "people") { const p = GN.readPerson(l); return el("li", null, el("b", { text: p.name }), p.facts ? " " + p.facts : ""); }
        const r = GN.readField(l);
        return el("li", { class: r.ok ? "" : "lt-bad" }, r.ok ? [el("b", { text: r.field.label }), " " + r.says] : r.error);
      }));
    }
    if (st.id === "void") body.push(el("div", { class: "lt-acts lt-g-start" }, el("button", { class: "btn lt-g-next", type: "button", onclick: next }, "Begin")));
    if (st.id === "name") body.push(el("label", { class: "lt-sr", for: "lt-g-name", text: "World name" }), fld({ id: "lt-g-name", name: "gname", maxlength: "160", placeholder: "Name your world" }, a.name, (v) => { a.name = v; }),
      el("div", { class: "lt-g-sparks", role: "group", "aria-label": "Invented examples" }, ...sparks("name", 3).map((x) => chip(x, () => { a.name = x; }))));
    if (st.id === "truth") body.push(el("label", { class: "lt-sr", for: "lt-g-truth", text: "The first truth" }), fld({ id: "lt-g-truth", rows: "3", maxlength: "2000", placeholder: "Anything at all. This world has no other rules yet." }, a.truth, (v) => { a.truth = v; }),
      el("div", { class: "lt-g-sparks", role: "group", "aria-label": "Invented examples" }, ...sparks("truth", 2).map((x) => chip(x.length > 46 ? x.slice(0, 44) + "…" : x, () => { a.truth = x; }))));
    if (st.id === "counts") { body.push(el("label", { class: "lt-sr", for: "lt-g-counts", text: "What the world keeps count of, one per line" }), fld({ id: "lt-g-counts", rows: "4", maxlength: "2000", placeholder: "Light 0 to 10, starts 6\nMap found yes/no\nSeason: thaw, bloom, ember, frost" }, a.counts, (v) => { a.counts = v; }),
      el("p", { class: "lt-fine", text: "A number with a range, a count, yes or no, a choice of words. Leave it empty for a world that keeps no count." }),
      preview, el("div", { class: "lt-g-sparks", role: "group", "aria-label": "Invented examples" }, ...sparks("counts", 4).map((x) => chip("+ " + x, () => { if (!a.counts.includes(x)) a.counts = addLine(a.counts, x); })))); }
    if (st.id === "place") body.push(
      el("label", { class: "lt-g-lab" }, "The first place", fld({ name: "gplace", maxlength: "80", placeholder: "The Bell Market" }, a.place.name, (v) => { a.place.name = v; })),
      el("label", { class: "lt-g-lab" }, "What someone notices there", fld({ name: "gplacetext", rows: "2", maxlength: "1000", placeholder: "What is in the air, underfoot, in the distance?" }, a.place.text, (v) => { a.place.text = v; })),
      el("label", { class: "lt-g-lab" }, "A way leads on to (optional)", fld({ name: "gnext", maxlength: "80", placeholder: "Another place" }, a.place.next, (v) => { a.place.next = v; })),
      el("div", { class: "lt-g-sparks", role: "group", "aria-label": "Invented examples" }, ...sparks("place", 2).map((x) => chip(x.name, () => { a.place.name = x.name; a.place.text = x.text; }))));
    if (st.id === "people") body.push(el("label", { class: "lt-sr", for: "lt-g-people", text: "Who is here, one per line" }), fld({ id: "lt-g-people", rows: "3", maxlength: "2000", placeholder: "Ione: the last ferryman" }, a.people, (v) => { a.people = v; }), preview,
      el("div", { class: "lt-g-sparks", role: "group", "aria-label": "Invented examples" }, ...sparks("people", 2).map((x) => chip("+ " + x.split(":")[0], () => { if (!a.people.includes(x)) a.people = addLine(a.people, x); }))),
      el("label", { class: "lt-g-lab" }, "What are they tested on? (optional)", fld({ name: "gstats", maxlength: "200", placeholder: "Nerve, Wits, Grace" }, a.stats, (v) => { a.stats = v; })),
      el("div", { class: "lt-g-sparks", role: "group", "aria-label": "Invented examples" }, ...sparks("stats", 2).map((x) => chip(x, () => { a.stats = x; }))));
    if (st.id === "law") {
      const ls = GN.lawSparks(a);
      body.push(el("label", { class: "lt-g-lab" }, "When", fld({ name: "gwhen", maxlength: "200", placeholder: "every turn" }, a.law.when, (v) => { a.law.when = v; })),
        el("div", { class: "lt-g-sparks", role: "group", "aria-label": "When" }, ...ls.when.map((x) => chip(x, () => { a.law.when = x; }))),
        el("label", { class: "lt-g-lab" }, "Then", fld({ name: "gthen", maxlength: "200", placeholder: ls.then[0] || "fact: The world remembers" }, a.law.then, (v) => { a.law.then = v; })),
        el("div", { class: "lt-g-sparks", role: "group", "aria-label": "Then" }, ...ls.then.map((x) => chip(x, () => { a.law.then = x; }))),
        el("p", { class: "lt-fine", text: "Leave both empty for a world with no laws yet. You can add rules, events and quests later." }));
    }
    if (st.id === "sky") {
      const opts = (id, key) => { const c = REG && REG.capabilities.find((x) => x.id === id); return c && c.params && c.params[key] ? c.params[key].options : []; };
      const pickBtn = (cls, label, on, set) => el("button", { class: cls + (on ? " on" : ""), type: "button", "aria-pressed": on ? "true" : "false", onclick: () => { set(); skyPreview(); draw(); } }, label);
      body.push(el("p", { class: "lt-g-lab", text: "Light" }),
        el("div", { class: "lt-g-swatches", role: "group", "aria-label": "Light" }, ...opts("backdrop.scene", "palette").map((x) =>
          pickBtn("lt-swatch", el("span", null, el("i", { "data-backdrop": x, "aria-hidden": "true" }), el("b", { text: x.replace(/-/g, " ") })), a.look.palette === x, () => { a.look.palette = a.look.palette === x ? "" : x; }))),
        el("p", { class: "lt-g-lab", text: "Weather" }),
        el("div", { class: "lt-g-sparks", role: "group", "aria-label": "Weather" }, ...opts("weather", "kind").filter((x) => x !== "none").map((x) =>
          pickBtn("lt-chip lt-spark", x, a.look.weather === x, () => { a.look.weather = a.look.weather === x ? "" : x; }))),
        el("p", { class: "lt-fine", text: "The table shows it at once. It only changes how the world looks, never what is true in it, and you can change it later under the World's look." }));
    }
    if (st.id === "begin") {
      const b = GN.build(a, { registry: REG });
      body.push(b.ok ? el("ul", { class: "lt-g-said" }, el("li", null, el("b", { text: a.name.trim() })), a.truth.trim() ? el("li", { class: "lt-g-truth", text: a.truth.trim() }) : null, ...b.said.map((x) => el("li", { text: x })))
        : el("p", { class: "lt-err", text: b.error }));
    }
    live();
    const acts = st.id === "void" ? null : el("div", { class: "lt-acts" },
      el("button", { class: "btn quiet small", type: "button", onclick: () => { gen.error = ""; gen.step--; draw(); } }, "Back"),
      st.id === "begin" ? el("button", { class: "btn lt-g-begin", type: "button", onclick: beginWorld }, "Begin the first turn")
        : el("button", { class: "btn lt-g-next", type: "button", onclick: next }, !st.required && isEmpty(st.id) ? "Leave it out" : "Next"));
    const card = el("div", { class: "lt-g-card", "data-step": st.id },
      el("p", { class: "lt-kicker", text: st.id === "void" ? "Genesis" : `Genesis · ${gen.step} of ${S.length - 1}` }),
      el("h2", { class: "lt-title", text: st.title }), el("p", { class: "lt-lede", text: st.ask }),
      ...body, gen.error ? el("p", { class: "lt-err", role: "alert", text: gen.error }) : null, acts);
    return card;
  }
  function isEmpty(id) {
    const a = gen.a;
    return id === "truth" ? !a.truth.trim() : id === "counts" ? !a.counts.trim() : id === "place" ? !a.place.name.trim() : id === "people" ? !a.people.trim() && !a.stats.trim() : id === "law" ? !a.law.when.trim() && !a.law.then.trim() : id === "sky" ? !a.look.palette && !a.look.weather : false;
  }
  function cosmosView() {
    const a = gen.a, stars = [];
    const r = (cls, t) => stars.push(el("li", { class: "lt-star " + cls, text: t }));
    if (a.name.trim()) r("lt-s-name", a.name.trim());
    if (a.truth.trim()) r("lt-s-truth", a.truth.trim().length > 60 ? a.truth.trim().slice(0, 58) + "…" : a.truth.trim());
    for (const l of a.counts.split(/\n|;/).map((x) => x.trim()).filter(Boolean)) { const f = GN.readField(l); if (f.ok) r("lt-s-count", f.field.label); }
    if (a.place.name.trim()) r("lt-s-place", a.place.name.trim());
    if (a.place.next.trim()) r("lt-s-place", a.place.next.trim());
    for (const l of a.people.split(/\n|;/).map((x) => x.trim()).filter(Boolean)) r("lt-s-person", GN.readPerson(l).name);
    if (a.law.when.trim() && a.law.then.trim()) r("lt-s-law", `${a.law.when.trim()} → ${a.law.then.trim()}`);
    if (a.look.palette || a.look.weather) r("lt-s-sky", [a.look.palette, a.look.weather].filter(Boolean).join(", ").replace(/-/g, " "));
    return el("div", { class: "lt-cosmos", "aria-label": "What exists so far" },
      el("ol", { class: "lt-g-steps", "aria-hidden": "true" }, ...GN.STEPS.slice(1).map((x, i) => el("li", { class: i + 1 < gen.step ? "done" : i + 1 === gen.step ? "now" : "" }))),
      stars.length ? el("ul", { class: "lt-stars" }, ...stars) : el("p", { class: "lt-void", text: "Nothing yet." }));
  }
  function draw() {
    const g = $(".lt-genesis");
    if (!g) return;
    g.replaceChildren(cosmosView(), genesisView());
    g.dataset.step = GN.STEPS[gen.step].id;
  }
  /* the genesis sky plays straight on the stage, as ordinary registered cues, before the world exists */
  function skyPreview() {
    if (!ST) return;
    const a = gen.a.look, c = [];
    if (a.palette) c.push({ id: "backdrop.scene", params: { palette: a.palette, glow: 0.6 } });
    if (a.weather) c.push({ id: "weather", params: { kind: a.weather, strength: 0.5 } });
    ST.play(c, {});
  }
  function next() {
    const S = GN.STEPS, st = S[gen.step];
    gen.error = "";
    if (st.id === "name" && !gen.a.name.trim()) { gen.error = "Give the world a name. Anything at all."; draw(); return; }
    if (st.id !== "void") {
      const b = GN.build(gen.a, { registry: REG });
      const at = b.ok ? -1 : S.findIndex((x) => x.id === b.step);
      if (!b.ok && at >= 0 && at <= gen.step) { gen.step = at; gen.error = b.error; draw(); focusG(); return; }
    }
    gen.step = Math.min(S.length - 1, gen.step + 1);
    draw(); focusG();
  }
  function focusG() { const f = $(".lt-genesis .lt-g-in") || $(".lt-genesis .lt-g-begin") || $(".lt-genesis .lt-g-next"); if (f) f.focus({ preventScroll: true }); const g = $(".lt-genesis"); if (g) g.scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" }); }
  function beginWorld() {
    const b = GN.build(gen.a, { registry: REG });
    if (!b.ok) { const at = GN.STEPS.findIndex((x) => x.id === b.step); if (at >= 0) gen.step = at; gen.error = b.error; draw(); return; }
    const errBox = el("ul", { class: "lt-errs" });
    addWorld(b.world, `${b.world.name} exists. ${b.world.places && b.world.places.length ? "It begins at " + b.world.places[0].name + ". " : ""}Write the first turn, or ask the storyteller.`, errBox).then((ok) => {
      if (ok) { gen.step = 0; gen.error = ""; gen.a = { name: "", truth: "", counts: "", place: { name: "", text: "", next: "" }, people: "", stats: "", law: { when: "", then: "" }, look: { palette: "", weather: "" } }; for (const k in sparkSeen) delete sparkSeen[k]; }
      else { gen.error = errBox.textContent || "The world couldn't be saved."; draw(); }
    });
  }

  function renderCreate() {
    const box = $(".lt-create");
    box.replaceChildren();
    if (GN) { box.append(el("section", { class: "lt-genesis", "aria-label": "Begin a world from nothing" }), el("p", { class: "lt-or", text: "Or set the whole table at once" })); draw(); }
    const rows = el("div", { class: "lt-frows" });
    const err = el("ul", { class: "lt-errs", role: "alert" });
    const form = el("form", { class: "lt-newworld", novalidate: true },
      el("p", { class: "lt-kicker", text: "A blank world" }),
      el("h2", { class: "lt-title", text: "Set the table" }),
      el("p", { class: "lt-lede", text: "Start empty. Name the world, then add the things your story keeps track of: a number, a place, a choice, a yes or no. Nothing is prefilled. Places, stats, bonds, rules, events and quests can be added once the world exists." }),
      el("label", { class: "lt-big" }, "World name", el("input", { name: "name", maxlength: "160", required: true, placeholder: "The Drowned Bell" })),
      el("label", { class: "lt-big" }, "Premise (optional)", el("textarea", { name: "premise", rows: "2", maxlength: "2000", placeholder: "What is true here before the first turn?" })),
      el("h3", { class: "lt-h3", text: "Fields" }), rows,
      el("button", { class: "btn quiet small", type: "button", onclick: () => { const r = fieldRow(); rows.append(r); r.querySelector("input").focus(); } }, "Add a field"),
      el("h3", { class: "lt-h3", text: "A character (optional)" }),
      el("div", { class: "lt-grid" },
        el("label", null, "Name", el("input", { name: "cname", maxlength: "80", placeholder: "Ione" })),
        el("label", { class: "wide" }, "Facts, one per line", el("textarea", { name: "cfacts", rows: "2", maxlength: "2000", placeholder: "The last ferryman" }))),
      err,
      el("div", { class: "lt-acts" },
        world ? el("button", { class: "btn quiet", type: "button", onclick: () => { creating = false; render(); } }, "Cancel") : null,
        el("button", { class: "btn", type: "submit" }, "Create world")),
      el("div", { class: "lt-example" },
        el("p", { class: "lt-fine", text: "Or see what a full world can do: a small invented sea crossing with places, a crew with stats, a bond, rules, events and quests. It's an ordinary world you can change or delete." }),
        el("button", { class: "btn quiet small", type: "button", "data-act": "example" }, "Open the example world")));
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const fd = new FormData(form);
      const r = E.createWorld({ name: fd.get("name"), premise: fd.get("premise"), fields: [...rows.children].map(readRow),
        characters: [{ name: fd.get("cname"), facts: fd.get("cfacts") }] });
      err.replaceChildren(...(r.ok ? [] : r.errors.slice(0, 6).map((x) => el("li", { text: x }))));
      if (!r.ok) { err.firstChild && err.scrollIntoView({ block: "nearest" }); return; }
      addWorld(r.world, `${r.world.name} is ready. Write the first turn.`, err);
    });
    box.append(form);
  }
  function addWorld(w, msg, errBox) {
    if (!store) { const t = "This browser won't save here."; if (errBox) errBox.append(el("li", { text: t })); else alertMsg(t); return Promise.resolve(false); }
    return serial(() => store.saveSerial(w, 0)).then((s) => {
      if (!s.ok) { if (errBox) errBox.append(el("li", { text: s.error })); else alertMsg(s.error); return false; }
      store.setActive(w.id);
      world = w; creating = false; proposal = null; failed = null; pastRev = null;
      closeSheet(); render(); stage(null); say(msg); input.focus();
      return true;
    });
  }

  /* An invented example, built through the same engine calls an author makes by hand. */
  function exampleWorld() {
    let w = E.createWorld({ name: "The Glass Drift", premise: "A crew of two crosses a sea that remembers every ship it has drowned. Somewhere past the reef, a lighthouse went dark.",
      fields: [{ label: "Hull", type: "int", min: 0, max: 10, default: 8 }, { label: "Food", type: "int", min: 0, max: 12, default: 5 },
        { label: "Credits", type: "int", min: 0, default: 3 }, { label: "Lamp lit", type: "boolean" }],
      characters: [{ name: "Mara", facts: "Navigator\nReads the stars" }, { name: "Ilo", facts: "Deckhand\nHears the reef sing" }] }).world;
    const d = (c) => { const r = E.define(w, w.rev, c); if (!r.ok) throw new Error(c.op + ": " + r.error); w = r.world; };
    d({ op: "addStat", stat: { label: "Wits", type: "int", min: -3, max: 10, default: 1 } });
    d({ op: "addStat", stat: { label: "Grit", type: "int", min: -3, max: 10, default: 1 } });
    d({ op: "addStat", stat: { label: "Heart", type: "int", min: -3, max: 10, default: 1 } });
    const [m, i] = w.characters;
    d({ op: "setStats", id: m.id, stats: { wits: 5, grit: 1, heart: 2 } });
    d({ op: "setStats", id: i.id, stats: { wits: 0, grit: 4, heart: 3 } });
    d({ op: "addPlace", item: { name: "Gull Dock", text: "Salt, rope and gulls. The last solid planks for a hundred miles." } });
    d({ op: "addPlace", item: { name: "Glass Reef", text: "The water turns green and still, and something below keeps time.", links: "Gull Dock" } });
    d({ op: "addPlace", item: { name: "Ember Isle", text: "Black sand, warm underfoot. Smoke threads up through the trees.", links: "Glass Reef" } });
    d({ op: "addPlace", item: { name: "The Drowned Lighthouse", text: "Its stair spirals up out of the tide. The lamp room is dark.", links: "Ember Isle" } });
    d({ op: "addRelation", item: { a: "Mara", b: "Ilo", label: "Trust", value: 1, min: -5, max: 5 } });
    d({ op: "addRule", item: { name: "Hunger", when: "every 2 turns", then: "Food -1" } });
    d({ op: "addRule", item: { name: "Starving", when: "Food <= 0", then: "Hull -2; Mara and Ilo Trust -1", text: "The crew goes hungry, and tempers fray." } });
    d({ op: "addRule", item: { name: "First smoke", when: "at Ember Isle", then: "fact: Someone lives on Ember Isle", once: true, text: "A thread of smoke rises from the trees. Someone is here." } });
    d({ op: "addRule", item: { name: "The light answers", when: "Lamp lit", then: "Credits +10; fact: Ships can find the isle again", once: true, text: "Far out on the water, a horn answers the light." } });
    d({ op: "addItem", item: { name: "Spyglass", holder: "Mara", text: "Brass, dented, and true. It finds the reef's teeth before the hull does." } });
    d({ op: "addItem", item: { name: "Lamp oil", qty: 2, text: "Two stoppered flasks. Enough to wake a lamp, if it still wants waking." } });
    d({ op: "addItem", item: { name: "Keeper's key", holder: "Ember Isle", text: "Iron, salt-bitten, on a loop of tarred cord." } });
    d({ op: "addRule", item: { name: "The key is warm", when: "has Keeper's key", then: "fact: The keeper is still alive", once: true, text: "The key is warm, as if someone let go of it a moment ago." } });
    d({ op: "addQuest", item: { title: "Make landfall", goal: "at Ember Isle", text: "Find solid ground past the reef." } });
    d({ op: "addQuest", item: { title: "Relight the lighthouse", goal: "Lamp lit", text: "Climb the drowned stair and wake the lamp." } });
    d({ op: "addEvent", item: { title: "Squall", text: "Black clouds roll in over the reef.", chance: 70, when: "at Glass Reef",
      choices: [{ label: "Reef the sails", check: "Wits vs 12", then: "fact: The sails held", else: "Hull -3" }, { label: "Run before the wind", then: "Mara and Ilo Trust +1; Food -1; Glass Reef remembers: a ship that ran from its storm" }] } });
    d({ op: "addEvent", item: { title: "The keeper's stair", text: "Water pours down the steps. The lamp room waits above.", chance: 100, when: "at The Drowned Lighthouse",
      choices: [{ label: "Climb the stair", check: "Grit vs 11", then: "Lamp lit = yes", else: "Hull -1; Mara and Ilo Trust -1" }, { label: "Leave it dark", then: "fact: The lighthouse stays dark; in 3 turns: Mara and Ilo Trust -1" }] } });
    d({ op: "addEvent", item: { title: "Driftwood", text: "A crate of salt fish bobs past the bow.", chance: 20, then: "Food +2" } });
    d({ op: "setPresentation", cues: [
      { when: "at Glass Reef", cue: "weather", params: { kind: "rain", strength: 0.8 } }, { when: "at Ember Isle", cue: "weather", params: { kind: "embers", strength: 0.6 } },
      { when: "Lamp lit", cue: "light.mood", params: { tone: "bright" } }, { when: "Hull <= 4", cue: "light.mood", params: { tone: "ember" } },
      { when: "at The Drowned Lighthouse", cue: "light.mood", params: { tone: "eerie" } },
      { when: "at The Drowned Lighthouse", cue: "backdrop.scene", params: { palette: "storm", glow: 0.55 } }, { when: "at Ember Isle", cue: "backdrop.scene", params: { palette: "dusk", glow: 0.5 } },
      { when: "always", cue: "backdrop.scene", params: { palette: "night-sea", glow: 0.45 } }, { when: "always", cue: "sound.ambience", params: { bed: "sea", level: 0.35 } },
      { when: "always", cue: "atmosphere.scene", params: { preset: "night-sea", intensity: 0.5 } },
      { when: "always", cue: "weather", params: { kind: "stars", strength: 0.5 } }, { when: "always", cue: "light.candle", params: { warmth: 0.6 } }] });
    const e = E.proposeEdit(w, "at", "Gull Dock"), r = E.commit(w, w.rev, e);
    if (!r.ok) throw new Error(r.error);
    return r.world;
  }

  /* ---------- the chronicle ---------- */
  function changeChip(c, undo, i) {
    const up = typeof c.from === "number" && typeof c.to === "number" ? (c.to > c.from ? "up" : "down") : "set";
    return el("li", { class: "lt-chg lt-" + up + (undo ? " lt-back" : "") + (/^(quest|rule|due|known|mind|time|vow|broke|honoured|motive)\.|^pending$/.test(c.field || "") ? " lt-mark" : ""), "data-path": c.field, style: i ? `--i:${i}` : null },
      el("span", { class: "lt-chg-l", text: c.label }), el("span", { class: "lt-chg-f", text: showVal(c.field, c.from) }),
      el("span", { class: "lt-arrow", "aria-label": "to", text: "→" }), el("b", { text: showVal(c.field, c.to) }));
  }
  /* the preview's hand: each change it would make dealt as a card, with how far it moves and, where the thing has
     limits, the pips it would win or lose. Same words as the chronicle's chips, so a confirmed turn reads the same. */
  const KIND_OF = (p) => (/^quest\./.test(p) ? "quest" : /^lost\./.test(p) ? "lost" : /^opened\./.test(p) ? "opened" : /^rel\./.test(p) ? "bond" : /^char\./.test(p) ? "stat"
    : /^(held|item)\./.test(p) ? "item" : p === "at" ? "place" : /^due\./.test(p) ? "omen" : p === "pending" ? "event" : /^ent\./.test(p) ? "codex"
    : /^(known|mind)\./.test(p) ? "known" : /^stand\./.test(p) ? "standing" : /^time\./.test(p) ? "time" : /^vow\./.test(p) ? "promise" : /^stock\./.test(p) ? "stock" : /^(broke|honoured)\./.test(p) ? "law" : /^env\./.test(p) ? "environment" : /^motive\./.test(p) ? "motive" : "count");
  function outcomeCard(c, i) {
    const num = typeof c.from === "number" && typeof c.to === "number", up = num ? (c.to > c.from ? "up" : "down") : "set";
    const rg = num ? rangeOf(c.field) : null;
    return el("li", { class: `lt-chg lt-card lt-${up}` + (/^(quest|rule|due|known|mind|time|vow|broke|honoured|motive)\.|^pending$/.test(c.field || "") ? " lt-mark" : ""), "data-path": c.field, "data-kind": KIND_OF(c.field || ""), style: `--i:${i}` },
      el("span", { class: "lt-chg-l", text: c.label }),
      num ? el("em", { class: "lt-chg-d", "aria-hidden": "true", text: signed(c.to - c.from) }) : null,
      el("span", { class: "lt-chg-row" }, el("span", { class: "lt-chg-f", text: showVal(c.field, c.from) }), el("span", { class: "lt-arrow", "aria-label": "to", text: "→" }), el("b", { text: showVal(c.field, c.to) })),
      rg ? gauge(rg.lo, rg.hi, c.to, c.from, rg.whole) : null);
  }
  function diceView(r) {
    if (r.why === "fate") return el("p", { class: "lt-fate", text: `Fate rolled ${r.total}` });
    return el("div", { class: "lt-roll" + (r.outcome ? " lt-" + r.outcome : "") },
      el("span", { class: "lt-roll-e", text: (r.why ? r.why + " · " : "Roll ") + r.expr }),
      el("span", { class: "lt-dice", "aria-label": "Dice " + r.dice.join(", ") }, ...r.dice.map((d) => el("i", { class: "lt-die", text: String(d) }))),
      el("span", { class: "lt-roll-t", text: "= " + r.total }),
      r.vs != null ? el("span", { class: "lt-roll-o", text: (r.outcome === "success" ? "Success" : "Failure") + " vs " + r.vs }) : null);
  }
  /* R22 rest: only a world with a rest rule, pursuit or event offers it; a tap previews the rest, nothing changes until confirmed */
  function restBtn(sug) {
    const r = (sug || []).find((s) => s.kind === "rest");
    if (!r) return null;
    const pending = world && world.marks && world.marks.pending;
    return el("div", { class: "lt-rest" }, el("button", { class: "lt-path lt-rest-btn", type: "button", "data-go": r.action, disabled: pending ? true : null },
      el("span", { "aria-hidden": "true", text: "☾" }), r.label), r.cost ? el("small", { class: "lt-fine", text: `A rest: ${r.cost}` }) : null);
  }
  const BEAT = { place: "Arrival", rule: "The world answers", quest: "Quest complete", event: "Something happens", choice: "You choose", check: "Check", outcome: "Outcome", item: "The pack", omen: "Foretold", meanwhile: "Meanwhile",
    learned: "Learned", standing: "Standing", rest: "Rest", time: "Kept time", promise: "Promised", kept: "Promise kept", broken: "Promise broken", trade: "Trade",
    breach: "Law broken", honoured: "Custom honoured", unseen: "Unseen", environment: "The world turns", told: "Told", motive: "Motive", resolved: "Motive resolved" };
  /* a standing beat reads "Old Shrine standing −2: the Silver Bell was taken from Old Shrine." (or "stays at 5" at its limit) */
  const standingWay = (text) => { const m = /^.+? ([+−-])\d+: /.exec(text || ""); return m ? (m[1] === "+" ? "up" : "down") : "held"; };
  function beatView(b) {
    const text = b.kind === "quest" ? b.text.replace(/^Quest complete:\s*/, "") : b.kind === "meanwhile" ? b.text.replace(/^Meanwhile,\s*/, "")
      : b.kind === "learned" ? b.text.replace(/^Learned:\s*/, "") : b.kind === "kept" || b.kind === "broken" ? b.text.replace(/^Promise (?:kept|broken):\s*/, "") : b.text;
    if (b.kind === "standing") {
      const way = standingWay(b.text);
      return el("p", { class: "lt-beat lt-b-standing lt-sd-" + way }, el("span", { text: way === "up" ? "Standing rises" : way === "down" ? "Standing falls" : "Standing holds" }), text);
    }
    /* R25: "Bought Lamp oil at Market for 2 Coin.", "Sold the Ledger page …", "Market restocks: …" */
    if (b.kind === "trade") {
      const way = /^Bought /.test(b.text) ? "buy" : /^Sold /.test(b.text) ? "sell" : "restock";
      return el("p", { class: "lt-beat lt-b-trade lt-tr-" + way }, el("span", { text: way === "buy" ? "Bought" : way === "sell" ? "Sold" : "Restocked" }), text);
    }
    /* R31: a motive fulfilled, a fear come true, or one set aside for now */
    if (b.kind === "resolved") { const way = / sets aside /.test(b.text) ? "aside" : /^What .+ feared has come/.test(b.text) ? "feared" : "fulfilled";
      return el("p", { class: "lt-beat lt-b-resolved lt-mo-" + way }, el("span", { text: way === "aside" ? "Set aside" : way === "feared" ? "Fear come true" : "Wish fulfilled" }), text); }
    /* R27: "Night falls: 4 turns have passed since Dusk." or "Weather holds at Clear: …, drawn 2 of 4." */
    if (b.kind === "environment") return el("p", { class: "lt-beat lt-b-environment" + (/^.+? holds at /.test(b.text) ? " lt-env-holds" : "") }, el("span", { text: /^.+? holds at /.test(b.text) ? "It holds" : BEAT.environment }), text);
    return el("p", { class: "lt-beat lt-b-" + b.kind }, el("span", { text: BEAT[b.kind] || b.kind }), text);
  }
  function turnBody(e, hand) {
    const story = e.story || [], checks = story.filter((b) => b.kind === "check");
    const changes = e.changes && e.changes.length
      ? (hand ? el("ul", { class: "lt-chgs lt-hand", "aria-label": "What would change" }, ...e.changes.map((c, i) => outcomeCard(c, i)))
        : el("ul", { class: "lt-chgs", "aria-label": "Changes" }, ...e.changes.map((c, i) => changeChip(c, false, i))))
      : null;
    const facts = (e.factsAdded || []).map((f) => el("p", { class: "lt-fact" }, el("span", { text: "New truth" }), f));
    return [
      e.narration ? el("p", { class: "lt-prose", text: e.narration.replace(/([^.!?…"”])$/, "$1.") }) : null,
      ...story.filter((b) => b.kind === "choice").map(beatView),
      ...(e.rolls || []).filter((r) => r.why !== "fate").map(diceView),
      hand ? changes : null, hand ? facts : null,
      ...story.filter((b) => b.kind !== "choice" && b.kind !== "check").map(beatView),
      ...(e.rolls || []).filter((r) => r.why === "fate").map(diceView),
      checks.length && !(e.rolls || []).some((r) => r.why && r.why !== "fate") ? checks.map(beatView) : null,
      hand ? null : changes, hand ? null : facts,
    ].flat().filter(Boolean);
  }
  /* the first turn's hint names only what this world already has, so a blank world stays blank */
  function firstHint() {
    if ((world.places || []).length) return "Take a path in the scene above, or write what happens.";
    const n = world.fields.find((f) => f.type === "int" || f.type === "number");
    if (n) return `Write what happens. Add a change after a semicolon, like “; ${n.label} -1”, or tap a quick change below.`;
    return "Write what happens, or say what is true with “fact: …”.";
  }
  /* The chronicle keeps the last few turns in view, like a game's log; the rest of the story folds behind one button,
     and a run of changes to the world's definition reads as one line rather than a column of them. */
  let chronAll = false;
  const KEEP = 4;
  function renderChronicle() {
    chron.replaceChildren();
    chron.classList.toggle("lt-all", chronAll);
    if (!world) return;
    const undone = new Map(world.log.filter((e) => e.kind === "undo").map((e) => [e.undoes, e.rev]));
    const rows = [];
    let defs = [];
    const flushDefs = () => {
      if (!defs.length) return;
      const last = defs[defs.length - 1];
      rows.push(defs.length === 1
        ? el("li", { class: "lt-note lt-define-note", "data-rev": last.rev }, el("span", { text: "The world changed" }), " ", last.note + ".")
        : el("li", { class: "lt-note lt-define-note", "data-rev": last.rev }, el("details", { class: "lt-defs-run" },
          el("summary", null, el("span", { text: "The world changed" }), ` ${defs.length} changes`),
          el("ul", null, ...defs.map((d) => el("li", { text: d.note + "." }))))));
      defs = [];
    };
    const append = (li) => { flushDefs(); rows.push(li); };
    for (const e of world.log) {
      if (e.kind === "turn") {
        const by = undone.get(e.rev);
        append(el("li", { class: "lt-turn" + (by ? " lt-undone" : "") + ((e.story || []).some((b) => b.kind === "event") ? " lt-has-event" : ""), "data-rev": e.rev },
          el("p", { class: "lt-tk" }, el("span", { text: "Turn " + e.turn }), by ? el("em", { text: "undone" }) : null),
          e.source ? sourceChip(e) : null,
          ...turnBody(e),
          !e.narration && !(e.changes || []).length && !(e.rolls || []).length && !(e.factsAdded || []).length && !(e.story || []).length ? el("p", { class: "lt-prose", text: e.action }) : null));
      } else if (e.kind === "edit") {
        append(el("li", { class: "lt-note" + (undone.get(e.rev) ? " lt-undone" : ""), "data-rev": e.rev }, el("span", { text: "Set by hand" }), el("ul", { class: "lt-chgs" }, ...e.changes.map((c) => changeChip(c))),
          ...(e.story || []).map(beatView)));
      } else if (e.kind === "undo") {
        const t = world.log.find((x) => x.rev === e.undoes);
        append(el("li", { class: "lt-note lt-undo-note", "data-rev": e.rev }, el("span", { text: "Undid " + (t && t.kind === "turn" ? "turn " + t.turn : "a hand edit") }),
          e.changes.length ? el("ul", { class: "lt-chgs" }, ...e.changes.map((c) => changeChip(c, true))) : null,
          e.factsRemoved && e.factsRemoved.length ? el("p", { class: "lt-fine", text: "Took back: " + e.factsRemoved.join("; ") }) : null));
      } else if (e.note === "World created") {
        append(el("li", { class: "lt-open", "data-rev": e.rev },
          el("p", { class: "lt-tk", text: world.origin ? "A new branch" : "The table is set" }),
          el("p", { class: "lt-prose", text: world.premise || "An empty world. Say what is true, then play." }),
          world.origin ? el("p", { class: "lt-fine", text: `Branched from ${world.origin.name} at turn ${world.origin.turn} (revision ${world.origin.rev}). The original is unchanged.` }) : null,
          world.turns === 0 && !world.origin ? el("p", { class: "lt-fine", text: firstHint() }) : null));
      } else if (e.kind === "define" && world.turns > 0) {
        defs.push(e);
      }
    }
    flushDefs();
    /* fold everything before the last few turns (an undo counts as one) */
    let seen = 0, cut = -1;
    for (let i = rows.length - 1; i >= 0; i--) if (rows[i].matches(".lt-turn, .lt-undo-note") && ++seen === KEEP) { cut = i; break; }
    if (cut > 0) {
      const old = rows.slice(0, cut), n = old.filter((li) => li.matches(".lt-turn")).length;
      for (const li of old) li.classList.add("lt-old");
      chron.append(el("li", { class: "lt-fold" }, el("button", { class: "lt-fold-btn", type: "button", "data-act": "fold", "aria-expanded": chronAll ? "true" : "false" },
        el("span", { "aria-hidden": "true", text: chronAll ? "▴" : "▾" }),
        chronAll ? "Fold the earlier story" : n ? `The story so far · ${n} earlier turn${n === 1 ? "" : "s"}` : "The story so far")));
    }
    chron.append(...rows);
  }

  /* ---------- last time: a short recap when a world with turns is opened, gone after the next change or Continue ---------- */
  function renderRecap(mode) {
    const box = $(".lt-recap");
    box.replaceChildren();
    const r = recapOn && mode === "play" && world && E.recap ? E.recap(world) : null;
    box.hidden = !r;
    if (!r) return;
    const when = (n) => (n <= 1 ? "next turn" : `in ${n} turns`);
    const facts = [
      r.where ? ["Where", r.where] : null,
      r.waiting ? ["Waiting", `${r.waiting.title}: choose 1 to ${r.waiting.choices}`] : null,
      ...r.soon.map((o) => ["Foretold", `${when(o.in)}, ${o.change}`]),
      r.quests.length ? ["Still open", r.quests.join(" · ") + (r.moreQuests ? ` and ${r.moreQuests} more` : "")] : null,
    ].filter(Boolean);
    box.append(...[
      el("p", { class: "lt-tk" }, el("span", { text: "Last time" }), el("em", { text: `after turn ${r.lastTurn}` })),
      el("ol", { class: "lt-recap-turns" }, ...r.since.map((t) => el("li", null, el("b", { text: "Turn " + t.turn }), " ", t.line))),
      facts.length ? el("dl", { class: "lt-recap-facts" }, ...facts.flatMap(([k, v]) => [el("dt", { text: k }), el("dd", { text: v })])) : null,
      el("button", { class: "btn small lt-recap-go", type: "button", "data-act": "recap" }, "Continue")].filter(Boolean));
  }

  /* ---------- the scene: the stage. Where the party is, who is there, what is at stake, and what the world keeps count of ---------- */
  /* what was set in motion and when it lands: the player can see it coming, and the turn count makes it plain */
  function foretoldStrip() {
    const list = E.foretold ? E.foretold(world) : [];
    if (!list.length) return null;
    const when = (n) => (n <= 1 ? "next turn" : `in ${n} turns`);
    return el("div", { class: "lt-foretold", role: "group", "aria-label": "Foretold" }, el("small", { text: "Foretold" }),
      el("ul", null, ...list.slice(0, 4).map((o) => el("li", { class: o.in <= 1 ? "lt-soon" : null },
        el("i", { class: "lt-count", "aria-hidden": "true", text: String(Math.max(1, o.in)) }), el("b", { text: when(o.in) }), " ", o.change))),
      list.length > 4 ? el("p", { class: "lt-fine", text: `and ${list.length - 4} more` }) : null);
  }
  /* one thing the world keeps count of, as a token: a meter of pips or a bar when it has limits, a coin when it doesn't,
     a lamp for yes or no, a tag for words. Feels the last change: the number ticks and the meter fills or drains. */
  function resToken(f, compact) {
    const v = world.values[f.id], from = was("f." + f.id, v), num = f.type === "int" || f.type === "number";
    const ranged = num && typeof f.min === "number" && typeof f.max === "number";
    const kind = f.type === "boolean" ? (v ? "lt-res-yes" : "lt-res-no") : ranged ? "lt-res-meter" : num ? "lt-res-coin" : "lt-res-tag";
    const val = el("em", { class: "lt-res-v", text: show(v) });
    const li = el("li", { class: "lt-res " + kind, "data-field": f.id },
      f.type === "boolean" ? el("i", { class: "lt-lamp", "aria-hidden": "true" }) : num && !ranged ? el("i", { class: "lt-coin", "aria-hidden": "true" }) : null,
      el("span", { class: "lt-res-l", text: f.label }), val,
      ranged && !compact ? el("small", { class: "lt-res-of", text: `of ${f.max}` }) : null,
      ranged ? gauge(f.min, f.max, v, from, f.type === "int") : null);
    if (from !== null) { if (num) { tick(val, from, v); flare(li, from, v); } else li.classList.add("lt-flip"); }
    return li;
  }
  function boardView(compact) {
    const fs = world.fields.filter((f) => f.type !== "string" || !E.placeField || !E.placeField(world) || E.placeField(world).id !== f.id || !(world.places || []).length);
    if (!fs.length) return null;
    return el("ul", { class: "lt-board" + (compact ? " lt-hud" : ""), "aria-label": compact ? "The count, at a glance" : "What the world keeps count of" }, ...fs.map((f) => resToken(f, compact)));
  }
  function statView(c, f) {
    const v = c.stats ? c.stats[f.id] : undefined, from = was(`c.${c.id}.${f.id}`, v);
    const val = el("em", { text: show(v) });
    const s = el("span", { class: "lt-stat" + (typeof v === "number" && v < 0 ? " lt-neg" : "") }, el("small", { text: f.label }), val,
      f.type === "int" && typeof f.max === "number" && f.max > 0 ? gauge(typeof f.min === "number" ? f.min : 0, f.max, v, from, true) : null);
    if (from !== null) { tick(val, from, v); flare(s, from, v); }
    return s;
  }
  function memView(c) {
    const mem = E.memoriesOf(world, c.name);
    if (!mem.length) return null;
    const last = mem[mem.length - 1];
    if (mem.length === 1) return el("span", { class: "lt-mem" }, el("span", { class: "lt-mem-k", text: "Remembers" }), " ", last);
    return el("details", { class: "lt-mem" }, el("summary", null, el("span", { class: "lt-mem-k", text: `Remembers · ${mem.length}` }), " ", last),
      el("ul", null, ...mem.slice(0, -1).reverse().map((m) => el("li", { text: m }))));
  }
  /* R30: who knows a thing of their own, for the sheet's list of what can be learned */
  function knownBy(k) {
    const by = E.mindsOf ? E.mindsOf(world).filter((x) => x.knows.includes(k.name)).map((x) => x.who) : [];
    return by.length ? el("small", { class: "lt-known-by", text: "Also known by " + by.join(", ") }) : null;
  }
  /* R30: what this person knows of their own, a short list; only in a world with something to learn, and only once they know something */
  function mindView(p) {
    const k = (world.knowledge || []).length && E.mindsOf ? (E.mindsOf(world).find((x) => x.id === p.id) || { knows: [] }).knows : [];
    if (!k.length) return null;
    return el("span", { class: "lt-mind" }, el("span", { class: "lt-mem-k", text: "Knows" }), " ", k.slice(0, 4).join(", ") + (k.length > 4 ? ` and ${k.length - 4} more` : ""));
  }
  /* R31: what this person wants or fears, open motives only, strongest first; only in a world with motives */
  function motiveView(p) {
    const all = (world.motives || []).length && E.motivesOf ? E.motivesOf(world).filter((x) => x.whoId === p.id && (x.state === "open" || x.state === "met")) : [];
    if (!all.length) return null;
    const top = all.map((x, i) => ({ x, i })).sort((a, b) => b.x.weight - a.x.weight || a.i - b.i).map((y) => y.x);
    const segs = top.slice(0, 2).flatMap((x, i) => [i ? " · " : null, el("span", { class: "lt-mem-k", text: x.aim === "wants" ? "Wants" : "Fears" }), " " + x.what]).filter(Boolean);
    return el("span", { class: "lt-want" }, ...segs, top.length > 2 ? ` and ${top.length - 2} more` : "");
  }
  function personView(c, held) {
    const carries = held.filter((x) => x.holder === c.id);
    return el("li", { class: "lt-token", "data-char": c.id, style: `--hue:${hueOf(c.name)}` },
      el("i", { class: "lt-sigil", "aria-hidden": "true", text: initial(c.name) }),
      el("b", { text: c.name }),
      c.facts && c.facts.length ? el("span", { class: "lt-role", text: c.facts[0] }) : null,
      (world.charFields || []).length ? el("span", { class: "lt-stats" }, ...(world.charFields || []).map((f) => statView(c, f))) : null,
      carries.length ? el("span", { class: "lt-carries" }, "Carries ", carries.map((x) => x.name + (x.qty > 1 ? ` ×${x.qty}` : "")).join(", ")) : null,
      mindView(c),
      motiveView(c),
      memView(c),
      offerView(c));
  }
  function bondView(r) {
    const lo = typeof r.min === "number" ? r.min : -10, hi = typeof r.max === "number" ? r.max : 10, from = was("r." + r.id, r.value);
    const warm = (x) => (hi === lo ? 0.5 : Math.max(0, Math.min(1, (x - lo) / (hi - lo))));
    const tie = el("span", { class: "lt-tie", "aria-hidden": "true" },
      el("i", { class: "lt-sigil lt-mini", style: `--hue:${hueOf(charName(r.a))}`, text: initial(charName(r.a)) }), el("i", { class: "lt-cord" }),
      el("i", { class: "lt-sigil lt-mini", style: `--hue:${hueOf(charName(r.b))}`, text: initial(charName(r.b)) }));
    const li = el("li", { class: "lt-bond" + (r.value < 0 ? " lt-neg" : ""), style: `--lt-warm:${warm(from === null ? r.value : from).toFixed(3)}` }, tie,
      el("span", { class: "lt-bond-t", text: `${charName(r.a)} & ${charName(r.b)} · ${r.label} ${r.value}` }),
      gauge(lo, hi, r.value, from, false) || el("span", { class: "lt-meter", "aria-hidden": "true" }, el("i", { style: "width:50%" })));
    if (from !== null) {
      li.classList.add(r.value > from ? "lt-warming" : "lt-cooling");
      requestAnimationFrame(() => requestAnimationFrame(() => li.style.setProperty("--lt-warm", warm(r.value).toFixed(3))));
      flare(li, from, r.value);
    }
    return li;
  }
  /* who else pursues something here, between the party's turns */
  function meanwhileView() {
    const over = (world.marks || {}).over || [], live = (world.agendas || []).filter((a) => !over.includes(a.id));
    if (!live.length) return null;
    return el("div", { class: "lt-meanwhile", role: "group", "aria-label": "Meanwhile" }, el("small", { text: "Meanwhile" }),
      el("ul", null, ...live.slice(0, 4).map((a) => el("li", { style: `--hue:${hueOf(actorOf(a.who))}` },
        el("i", { class: "lt-sigil lt-mini", "aria-hidden": "true", text: initial(actorOf(a.who)) }),
        el("span", null, el("strong", { text: actorOf(a.who) }), " wants to ", a.goal.replace(/^to\s+/i, ""), el("small", { text: ` · acts ${/^(every|while|on|each)\b/i.test(a.when) ? a.when : "when " + a.when}` }))))),
      live.length > 4 ? el("p", { class: "lt-fine", text: `and ${live.length - 4} more` }) : null);
  }
  /* R19 ripples on the stage: how places and groups regard the party, and what it has come to know. Only what the world
     defines is shown, and only what has been learned: a secret not yet learned stays off the table. */
  function standingsView() {
    const list = world.standings || [];
    if (!list.length) return null;
    return el("ul", { class: "lt-standings", "aria-label": "How they regard the party" }, ...list.map((sd) => {
      const who = standerName(sd.who), from = was("s." + sd.id, sd.value), ranged = typeof sd.min === "number" && typeof sd.max === "number";
      const val = el("em", { class: "lt-sd-v", text: show(sd.value) });
      const li = el("li", { class: "lt-sd" + (sd.value < 0 ? " lt-neg" : sd.value > 0 ? " lt-pos" : ""), "data-standing": sd.id, style: `--hue:${hueOf(who)}` },
        el("i", { class: "lt-sigil lt-mini", "aria-hidden": "true", text: initial(who) }),
        el("span", { class: "lt-sd-l", text: standingLabel(sd) }), val,
        ranged ? gauge(sd.min, sd.max, sd.value, from, false) : null);
      if (from !== null) { tick(val, from, sd.value); flare(li, from, sd.value); }
      return li;
    }));
  }
  function knownView() {
    const known = (world.marks || {}).known || [], list = (world.knowledge || []).filter((k) => known.includes(k.id));
    if (!list.length) return null;
    const before = felt && felt.id === world.id && felt.rev !== world.rev ? felt.k : null;
    return el("div", { class: "lt-known", role: "group", "aria-label": "What the party knows" }, el("small", { text: "The party knows" }),
      el("ul", null, ...list.map((k) => el("li", { class: before && !before.includes(k.id) ? "lt-k-new" : null },
        el("i", { class: "lt-k-mark", "aria-hidden": "true", text: "✧" }), el("b", { text: k.name }), k.text ? el("span", { text: " " + k.text }) : null))));
  }
  /* R24 promises on the stage: what is still owed, with its due turn, and the last few kept or broken. Only in a world
     whose author defined a kind of promise. A promise just kept or broken glows once; with reduced motion it holds still. */
  function promisesView() {
    if (!(world.promiseKinds || []).length || !E.promisesOf) return null;
    const all = E.promisesOf(world), open = all.filter((v) => v.state === "open"), done = all.filter((v) => v.state !== "open").slice(-3).reverse();
    if (!open.length && !done.length) return null;
    const before = felt && felt.id === world.id && felt.rev !== world.rev ? felt.p : null;
    const fresh = (v) => !!before && before[v.id] !== (world.marks.vows || {})[v.id];
    const who = (v) => v.who.charAt(0).toUpperCase() + v.who.slice(1);
    const left = (v) => (v.in <= 0 ? "overdue" : v.in === 1 ? "due next turn" : `due turn ${v.due} · ${v.in} turns left`);
    return el("div", { class: "lt-vows", role: "group", "aria-label": "Promises" }, el("small", { text: "Promises" }),
      el("ul", null,
        ...open.map((v) => el("li", { class: "lt-vow lt-vow-open" + (v.in <= 1 ? " lt-soon" : "") + (fresh(v) ? " lt-v-fresh" : ""), "data-vow": v.id },
          el("i", { class: "lt-vow-mark", "aria-hidden": "true", text: "◇" }), el("b", { text: `${who(v)} to ${v.toName}` }), " ", v.words, el("small", { text: ` · ${left(v)}` }))),
        ...done.map((v) => el("li", { class: `lt-vow lt-vow-${v.state}` + (fresh(v) ? " lt-v-fresh" : ""), "data-vow": v.id },
          el("i", { class: "lt-vow-mark", "aria-hidden": "true", text: v.state === "kept" ? "◆" : "✕" }),
          el("span", { class: "lt-vow-k", text: v.state === "kept" ? "Kept" : "Broken" }), " ", el("b", { text: `${who(v)} to ${v.toName}` }), " ", v.words,
          el("small", { text: Number.isInteger(v.at) && v.at >= 1 ? ` · turn ${v.at}` : "" })))),
      all.length - open.length > 3 ? el("p", { class: "lt-fine", text: `and ${all.length - open.length - 3} more kept or broken before` }) : null);
  }
  /* R26: a quiet note of the laws and customs that hold where the party is, read from the engine (lawsHere). Only in a
     world whose author wrote one. A law broken by the last confirmed turn glows once; with reduced motion it holds still. */
  function lawsView() {
    const list = (world.laws || []).length && E.lawsHere ? E.lawsHere(world) : [];
    if (!list.length) return null;
    const before = felt && felt.id === world.id && felt.rev !== world.rev ? felt.l || {} : null;
    const fresh = (l) => !!before && l.lastBroken !== undefined && before[l.id] !== l.lastBroken;
    const where = (world.marks || {}).at ? placeName(world.marks.at) : "";
    return el("div", { class: "lt-laws", role: "note", "aria-label": where ? `Laws and customs at ${where}` : "Laws and customs" },
      el("small", { text: where ? "Held here" : "Held everywhere" }),
      el("ul", null, ...list.map((l) => el("li", { class: "lt-law" + (l.forbids ? " lt-law-forbids" : " lt-law-expects") + (fresh(l) ? " lt-law-fresh" : "") + (l.honoured ? " lt-law-honoured" : ""), "data-law": l.id },
        el("i", { class: "lt-law-mark", "aria-hidden": "true", text: l.forbids ? "⊘" : "◎" }), el("b", { text: l.name }),
        ` ${l.forbids ? "forbids" : "expects"} ${(l.forbids || l.expects).join(", ")}`,
        el("small", { text: [l.everywhere ? "everywhere" : `held by ${l.held}`, l.witness ? `seen only when ${l.witness}` : "", l.honoured ? "honoured" : "",
          l.lastBroken !== undefined ? (world.turns - l.lastBroken === 0 ? "broken this turn" : `broken ${world.turns - l.lastBroken} turn${world.turns - l.lastBroken === 1 ? "" : "s"} ago`) : ""].filter(Boolean).map((x) => " · " + x).join("") })))));
  }
  /* R27 the world's own environment on the stage: each track's state now, how long it has held and what comes next.
     Only in a world whose author defined a track; a blank world imposes no day, night or season. A state that just
     changed glows once; under reduced motion it holds still (no snapshot is taken). */
  function envView() {
    const list = (world.tracks || []).length && E.environmentOf ? E.environmentOf(world) : [];
    if (!list.length) return null;
    const before = felt && felt.id === world.id && felt.rev !== world.rev ? felt.env || {} : null;
    const when = (x) => x.next && x.changesIn ? `${x.next} in ${x.changesIn} turn${x.changesIn === 1 ? "" : "s"}` : x.changesIn ? `changes in ${x.changesIn} turn${x.changesIn === 1 ? "" : "s"}` : x.held ? `for ${x.held} turn${x.held === 1 ? "" : "s"}` : "";
    return el("div", { class: "lt-env", role: "group", "aria-label": "The world's own environment" }, el("small", { text: "The world around" }),
      el("ul", null, ...list.map((x) => {
        const t = world.tracks.find((y) => y.id === x.id), fresh = before && before[x.id] !== undefined && before[x.id] !== t.state;
        return el("li", { class: "lt-env-t" + (fresh ? " lt-env-new" : ""), "data-track": x.id },
          el("span", { class: "lt-env-n", text: x.name }), el("b", { text: x.now }),
          x.text ? el("span", { class: "lt-env-x", text: " " + x.text }) : null,
          when(x) ? el("small", { text: ` · ${when(x)}` }) : null);
      })));
  }
  function renderScene() {
    scene.replaceChildren();
    scene.hidden = !world || creating || !(r2(world) || world.fields.length || world.characters.length);
    if (scene.hidden) return;
    const stage = el("div", { class: "lt-stage" });
    scene.append(stage);
    const marks = world.marks || {}, here = marks.at ? (world.places || []).find((p) => p.id === marks.at) : null;
    const sug = E.suggestActions(world, 12);
    if ((world.places || []).length) {
      const paths = sug.filter((s) => s.kind === "travel"), moved = felt && felt.id === world.id && felt.rev !== world.rev && felt.at !== (marks.at || "");
      const others = here ? (world.entities || []).filter((e) => e.place === here.id) : [];
      stage.append(el("div", { class: "lt-place" + (moved ? " lt-arriving" : "") },
        el("p", { class: "lt-kicker", text: here ? "The party is at" : "The party is nowhere yet" }),
        el("h3", { class: "lt-place-name", text: here ? here.name : "Choose where to begin" }),
        here && here.text ? el("p", { class: "lt-place-text", text: here.text }) : null,
        others.length ? el("ul", { class: "lt-others", "aria-label": "Also here" }, ...others.slice(0, 6).map((e) => el("li", { style: `--hue:${hueOf(e.name)}` },
          el("i", { class: "lt-sigil lt-mini", "aria-hidden": "true", text: initial(e.name) }), e.name,
          ...Object.keys(e.values || {}).slice(0, 2).map((k) => { const kf = ((world.kinds || []).find((x) => x.id === e.kind) || { fields: [] }).fields.find((x) => x.id === k);
            const v = e.values[k], from = was(`e.${e.id}.${k}`, v), n = el("em", { text: show(v) }); if (from !== null) tick(n, from, v);
            return el("small", null, " " + (kf ? kf.label : k) + " ", n); }), mindView(e), motiveView(e)))) : null,
        here && E.memoriesOf(world, here.name).length ? el("div", { class: "lt-remembers" }, el("small", { text: "This place remembers" }),
          el("ul", null, ...E.memoriesOf(world, here.name).slice(-3).map((m) => el("li", { text: m })))) : null,
        foretoldStrip(),
        paths.length ? el("div", { class: "lt-paths", role: "group", "aria-label": "Paths from here" },
          ...paths.map((s) => el("button", { class: "lt-path", type: "button", "data-go": s.action, disabled: marks.pending ? true : null }, el("span", { "aria-hidden": "true", text: "➝" }), s.label.replace(/^Go to /, "")))) :
          el("p", { class: "lt-fine", text: marks.pending ? `Answer “${(eventOf(marks.pending) || { title: "the event" }).title}” before moving on.` : "No paths lead on from here." }),
        paths.length && paths[0].cost ? el("p", { class: "lt-fine lt-road", text: `Each journey: ${paths[0].cost}` }) : null,
        restBtn(sug),
        paths.length && marks.pending ? el("p", { class: "lt-fine lt-blocked", text: `Answer “${(eventOf(marks.pending) || { title: "the event" }).title}” before moving on.` }) : null));
    } else {
      const fs = foretoldStrip(), rb = restBtn(sug);
      if (fs || rb) stage.append(el("div", { class: "lt-place lt-place-none" }, fs, rb));
    }
    const env = envView(); if (env) stage.append(env); /* R27 */
    const market = marketView(marks);
    if (market) stage.append(market);
    const board = boardView(false);
    if (board) stage.append(board);
    const mw = meanwhileView();
    if (mw) stage.append(mw);
    const held = (world.items || []).filter((x) => x.qty > 0);
    if (world.characters.length) {
      const rels = world.relations || [];
      stage.append(el("ul", { class: "lt-party", "aria-label": "The cast" }, ...world.characters.map((c) => personView(c, held))));
      if (rels.length) stage.append(el("ul", { class: "lt-bonds", "aria-label": "Bonds" }, ...rels.map(bondView)));
    }
    const lv = lawsView();
    if (lv) stage.append(lv);
    const sds = standingsView(), kv = knownView(), vw = promisesView();
    if (sds) stage.append(sds);
    if (kv) stage.append(kv);
    if (vw) stage.append(vw);
    if ((world.items || []).length) stage.append(packView(held, here, marks));
    /* quests still waiting for their chance stay hidden on the table; a lost one stays, struck through, so the loss is seen */
    const qs = (world.quests || []).filter((q) => questOf(world, q) !== "waiting");
    if (qs.length) {
      const prev = felt && felt.id === world.id && felt.rev !== world.rev ? felt.q : null;
      stage.append(el("ul", { class: "lt-qstrip", "aria-label": "Quests" }, ...qs.map((q) => {
        const st = questOf(world, q), fresh = prev && prev[q.id] && prev[q.id] !== st;
        return el("li", { class: "lt-q" + (st === "done" ? " lt-q-done" : st === "lost" ? " lt-q-lost" : "") + (fresh && st === "done" ? " lt-q-sealing" : fresh && st === "lost" ? " lt-q-striking" : fresh ? " lt-q-opening" : "") },
          el("i", { class: "lt-qseal", "aria-hidden": "true" }), el("b", { text: q.title }), el("span", { text: st === "done" ? "Done" : st === "lost" ? "Lost" : (q.text || q.goal) + (q.closes ? ` · lost if ${q.closes}` : "") }));
      })));
    }
  }

  /* ---------- R25 trade: the market where the party is, its goods priced in the world's own numbers and items ----------
     Read from the engine (tradeHere), never worked out here. Each Buy or Sell button previews through data-go like any
     other action, so the engine checks it and nothing changes until the turn is confirmed. A world without a market,
     or a party away from one, shows nothing. Under reduced motion the counts hold still (no snapshot is taken). */
  const restockWords = (r) => (/^(?:every|on|each|after|while|when)\b/i.test(r) ? r : "when " + r);
  function marketView(marks) {
    const list = E.tradeHere ? E.tradeHere(world) : [];
    if (!list.length) return null;
    const wait = !!marks.pending;
    return el("div", { class: "lt-markets" }, ...list.map((mk) => {
      const row = (g) => {
        const buying = g.side === "offers", left = typeof g.left === "number" ? el("em", { text: String(g.left) }) : null;
        const from = left ? was("k." + g.id, g.left) : null;
        if (left && from !== null) tick(left, from, g.left);
        const moved = g.price !== g.base;
        return el("li", { class: "lt-good" + (g.reason ? " lt-good-no" : "") + (from !== null ? (g.left > from ? " lt-gain" : " lt-loss") : ""), "data-good": g.id, style: `--hue:${hueOf(g.what)}` },
          el("i", { class: "lt-glyph", "aria-hidden": "true", text: initial(g.what) }),
          el("span", { class: "lt-good-n" }, el("b", { text: g.what }), el("small", { text: `The party has ${show(g.have)}` })),
          el("span", { class: "lt-price" + (moved ? (g.price < g.base ? " lt-cheaper" : " lt-dearer") : "") },
            moved ? el("s", { "aria-hidden": "true", text: String(g.base) }) : null, el("b", { text: `${g.price} ${g.in}` }),
            moved ? el("span", { class: "lt-sr", text: ` (usually ${g.base})` }) : null),
          left ? el("small", { class: "lt-left" }, left, buying ? " left" : " wanted") : null,
          el("button", { class: "lt-iact lt-trade-btn", type: "button", "data-go": g.action, disabled: wait ? true : null, "aria-label": `${buying ? "Buy" : "Sell"} ${g.what} for ${g.price} ${g.in}` }, buying ? "Buy" : "Sell"),
          g.why.length ? el("small", { class: "lt-fine lt-price-why", text: `${g.price < g.base ? "Cheaper" : "Dearer"}: ${g.why.join("; ")}` }) : null,
          g.reason && !wait ? el("small", { class: "lt-fine lt-good-why", text: g.reason }) : null);
      };
      const sells = mk.goods.filter((g) => g.side === "offers"), buys = mk.goods.filter((g) => g.side === "wants");
      return el("section", { class: "lt-market", "data-market": mk.id, "aria-label": `Trade ${mk.place ? "at" : "with"} ${mk.who}` },
        el("p", { class: "lt-kicker", text: `Trade ${mk.place ? "at" : "with"} ${mk.who}` }),
        mk.text ? el("p", { class: "lt-fine lt-market-text", text: mk.text }) : null,
        sells.length ? el("div", { class: "lt-mk-side" }, el("small", { class: "lt-mk-h", text: "For sale" }), el("ul", { class: "lt-goods", "aria-label": `${mk.who} sells` }, ...sells.map(row))) : null,
        buys.length ? el("div", { class: "lt-mk-side" }, el("small", { class: "lt-mk-h", text: "Wanted" }), el("ul", { class: "lt-goods", "aria-label": `${mk.who} buys` }, ...buys.map(row))) : null,
        mk.restock ? el("p", { class: "lt-fine", text: `Restocks ${restockWords(mk.restock)}.` }) : null,
        wait ? el("p", { class: "lt-fine lt-blocked", text: `Answer “${(eventOf(marks.pending) || { title: "the event" }).title}” before trading.` }) : null,
        el("p", { class: "lt-fine", text: "A tap previews the trade; nothing changes until you confirm." }));
    }));
  }

  /* what this person could do here: told intents, read from the scene; a tap asks the chosen storyteller, nothing is saved until confirmed */
  function offerView(c) {
    const list = TL && TL.offers ? TL.offers(world, c.id) : [];
    if (!list.length) return null;
    return el("div", { class: "lt-deeds", role: "group", "aria-label": `What ${c.name} could do` },
      ...list.map((o) => el("button", { class: "lt-deed lt-k-" + o.kind, type: "button", "data-tell": o.intent, title: o.why || null, disabled: busy || telling ? true : null }, o.label)));
  }

  /* ---------- the pack: what the party carries, what each one holds, and what lies here ---------- */
  function packView(held, here, marks) {
    const wait = !!marks.pending, isPlace = (id) => (world.places || []).some((p) => p.id === id);
    const mine = held.filter((x) => !x.holder || !isPlace(x.holder)), lying = here ? held.filter((x) => x.holder === here.id) : [];
    const act = (label, action, extra = {}) => el("button", { class: "lt-iact", type: "button", "data-go": action, disabled: wait ? true : null, ...extra }, label);
    const tile = (x) => {
      const who = x.holder ? world.characters.find((c) => c.id === x.holder) : null;
      const acts = [act(x.qty > 1 ? "Use one" : "Use up", `use the ${x.name}`, { "aria-label": `Use ${x.qty > 1 ? "one" : "up the"} ${x.name}` })];
      if (here) acts.push(act("Leave here", `drop the ${x.name}`));
      for (const c of world.characters.slice(0, 4)) if (!who || c.id !== who.id) acts.push(act(`To ${c.name}`, `give the ${x.name} to ${c.name}`, { "aria-label": `Give the ${x.name} to ${c.name}` }));
      if (who) acts.push(act("To the pack", `give the ${x.name} to the party`));
      const from = was("i." + x.id, x.qty);
      const tileEl = el("li", { class: from !== null ? (x.qty > from ? "lt-gain" : "lt-loss") : null }, el("details", { class: "lt-itile" },
        el("summary", null, el("i", { class: "lt-glyph", "aria-hidden": "true", style: `--hue:${hueOf(x.name)}`, text: initial(x.name) }),
          el("b", { text: x.name }), x.qty > 1 ? el("span", { class: "lt-qty", text: "×" + x.qty }) : null,
          el("small", { text: who ? who.name + " carries it" : x.text ? x.text.slice(0, 60) : "In the pack" })),
        x.text && who ? el("p", { class: "lt-fine", text: x.text }) : null,
        el("div", { class: "lt-iacts", role: "group", "aria-label": `What to do with the ${x.name}` }, ...acts)));
      return tileEl;
    };
    return el("div", { class: "lt-pack" },
      el("p", { class: "lt-kicker", text: "The pack" }),
      mine.length ? el("ul", { class: "lt-tiles", "aria-label": "Carried" }, ...mine.map(tile)) : el("p", { class: "lt-fine", text: "Nothing carried yet." }),
      lying.length ? el("div", { class: "lt-lying", role: "group", "aria-label": "Lying here" }, el("span", { class: "lt-fine", text: `At ${here.name}:` }),
        ...lying.map((x) => el("button", { class: "lt-find", type: "button", "data-go": `get the ${x.name}`, disabled: wait ? true : null },
          el("span", { "aria-hidden": "true", text: "✦" }), `Pick up the ${x.name}` + (x.qty > 1 ? ` (${x.qty})` : "")))) : null);
  }

  /* ---------- the world's event, waiting for an answer ---------- */
  function partyCheck(ch) {
    if (!ch || !ch.check) return false;
    const r = E.readCheck(world, ch.check);
    return !r.error && !!r.stat;
  }
  /* the chance a choice's check succeeds: a d20 plus the stat (the best of the party, or whoever tries) against its number */
  function oddsOf(ch, who) {
    if (!ch || !ch.check) return null;
    const r = E.readCheck(world, ch.check);
    if (r.error) return null;
    let mod;
    if (r.slot) mod = r.slot.get(world);
    else {
      const cs = world.characters.filter((c) => !who || c.name === who);
      if (!cs.length) return null;
      mod = Math.max(...cs.map((c) => c.stats[r.stat.id]));
    }
    if (!Number.isSafeInteger(mod)) return null;
    return Math.max(0, Math.min(20, 21 - (r.vs - mod))) * 5;
  }
  function oddsView(p) {
    const tone = p >= 70 ? "lt-good" : p >= 40 ? "lt-even" : "lt-hard";
    return el("span", { class: "lt-odds " + tone }, el("i", { class: "lt-odds-bar", "aria-hidden": "true" }, el("i", { style: `width:${p}%` })), el("span", { text: `${p}% to succeed` }));
  }
  function renderEvent() {
    evBox.replaceChildren();
    const ev = world && world.marks && world.marks.pending ? eventOf(world.marks.pending) : null;
    evBox.hidden = !ev || creating;
    root.classList.toggle("lt-waiting", !!ev && !creating);
    if (!ev || creating) return;
    const id = "lt-ev-" + ev.id;
    evBox.setAttribute("aria-labelledby", id);
    const who = ev.choices.some(partyCheck) && world.characters.length > 1
      ? el("select", { class: "lt-who", "aria-label": "Who tries" }, el("option", { value: "", text: "The best of the party" }), ...world.characters.map((c) => el("option", { value: c.name, text: c.name })))
      : null;
    const cards = ev.choices.map((c, i) => {
      const odds = oddsOf(c, "");
      return el("button", { class: "lt-choice" + (c.check ? " lt-risky" : " lt-sure"), type: "button", "data-choice": String(i + 1), "data-party": partyCheck(c) ? "1" : null },
        el("b", { text: c.label }), c.check ? el("small", { text: c.check.replace(/\s+vs\s+/i, " against ") }) : el("small", { text: "No roll" }),
        odds !== null ? oddsView(odds) : null);
    });
    if (who) who.addEventListener("change", () => {
      ev.choices.forEach((c, i) => {
        if (!partyCheck(c)) return;
        const o = oddsOf(c, who.value), old = cards[i].querySelector(".lt-odds");
        if (old && o !== null) old.replaceWith(oddsView(o));
      });
    });
    evBox.append(el("p", { class: "lt-kicker", text: "Something happens" }), el("h3", { class: "lt-ev-title", id, text: ev.title }),
      ev.text ? el("p", { class: "lt-ev-text", text: ev.text }) : null,
      el("div", { class: "lt-choices", "data-n": String(ev.choices.length) }, ...cards),
      who ? el("label", { class: "lt-who-l" }, "Who tries", who) : null);
  }
  function chooseAction(n) {
    const ev = eventOf(world.marks.pending), c = ev && ev.choices[n - 1], who = evBox.querySelector(".lt-who");
    return `choose ${n}` + (c && partyCheck(c) && who && who.value ? ` with ${who.value}` : "");
  }

  /* ---------- fields, facts, cast and the world's definition ---------- */
  function editor(sl, done) {
    const f = sl.def;
    let ctl;
    if (sl.type === "boolean") ctl = el("select", { name: "v" }, el("option", { value: "yes", text: "Yes" }), el("option", { value: "no", text: "No" }));
    else if (sl.type === "enum") ctl = el("select", { name: "v" }, ...f.options.map((o) => el("option", { value: o, text: o })));
    else if (sl.type === "place") ctl = el("select", { name: "v" }, el("option", { value: "", text: "Nowhere" }), ...(world.places || []).map((p) => el("option", { value: p.name, text: p.name })));
    else ctl = el("input", { name: "v", inputmode: sl.type === "string" ? "text" : "decimal", maxlength: "500" });
    const cur = sl.value;
    ctl.value = sl.type === "boolean" ? (cur ? "yes" : "no") : sl.type === "place" ? (cur ? placeName(cur) : "") : String(cur);
    ctl.setAttribute("aria-label", "New value for " + sl.label);
    const err = el("p", { class: "lt-err", role: "alert" });
    const form = el("form", { class: "lt-edit", novalidate: true }, ctl,
      el("button", { class: "btn small", type: "submit" }, "Save"),
      el("button", { class: "btn quiet small", type: "button", onclick: () => form.remove() }, "Cancel"), err);
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const p = E.proposeEdit(world, sl.path, ctl.value);
      if (!p.ok) { err.textContent = p.errors[0]; ctl.focus(); return; }
      const c = p.changes[0];
      feel();
      apply(p).then((r) => {
        if (!r) felt = null;
        if (r) { render(); stage(r.entry); say(`${sl.label} is now ${showVal(c.field, c.to)}.`); if (done) done(); }
        else err.textContent = failed ? failed.error : "Not saved.";
      });
    });
    return form;
  }
  function editBtn(host, sl) {
    return el("button", { class: "lt-link", type: "button", "aria-label": "Edit " + sl.label, onclick: () => {
      if (!host.querySelector(".lt-edit")) host.append(editor(sl));
      host.querySelector(".lt-edit [name=v]").focus();
    } }, "Edit");
  }
  function renderInspector() {
    const fl = $(".lt-fields");
    fl.replaceChildren();
    $(".lt-fields-none").hidden = !!(world && world.fields.length);
    if (!world) return;
    for (const f of world.fields) {
      const meta = { int: "whole number", number: "number", string: "text", boolean: "yes / no", enum: "choice" }[f.type]
        + (f.min != null || f.max != null ? ` · ${f.min != null ? f.min : "…"} to ${f.max != null ? f.max : "…"}` : "");
      const li = el("li", { class: "lt-field lt-t-" + f.type, "data-field": f.id },
        el("span", { class: "lt-fl", text: f.label }),
        el("span", { class: "lt-fv", text: show(world.values[f.id]) }),
        el("span", { class: "lt-fm", text: meta }));
      li.append(el("span", { class: "lt-fb" },
        editBtn(li, { path: f.id, label: f.label, type: f.type, def: f, value: world.values[f.id] }),
        el("button", { class: "lt-link lt-danger", type: "button", "aria-label": "Remove the field " + f.label, onclick: () => {
          if (!window.confirm(`Remove the field “${f.label}” from ${world.name}? Its value goes too. Turns already played stay in the chronicle.`)) return;
          defineChange({ op: "removeField", id: f.id }, `Removed ${f.label}.`);
        } }, "Remove")));
      if (typeof f.min === "number" && typeof f.max === "number" && (f.type === "int" || f.type === "number")) {
        const pct = f.max === f.min ? 100 : Math.round(((world.values[f.id] - f.min) / (f.max - f.min)) * 100);
        li.append(el("span", { class: "lt-meter", "aria-hidden": "true" }, el("i", { style: `width:${Math.max(0, Math.min(100, pct))}%` })));
      }
      fl.append(li);
    }
    const facts = $(".lt-facts");
    facts.replaceChildren(...(world.facts.length ? world.facts.map((f) => el("li", { text: f })) : [el("li", { class: "lt-none", text: "None yet. Write “fact: …” in a turn." })]));
    const cast = $(".lt-cast"), cfs = world.charFields || [];
    cast.replaceChildren(...(world.characters.length ? world.characters.map((c) => {
      const li = el("li", { class: "lt-char", "data-char": c.id }, el("b", { text: c.name }));
      if (cfs.length) li.append(el("ul", { class: "lt-cstats" }, ...cfs.map((f) => {
        const s = el("li", { class: "lt-cstat" }, el("span", { text: f.label }), el("b", { text: show(c.stats[f.id]) }));
        s.append(editBtn(s, { path: `char.${c.id}.${f.id}`, label: `${c.name} ${f.label}`, type: f.type, def: { ...f, label: `${c.name} ${f.label}` }, value: c.stats[f.id] }));
        return s;
      })));
      if (c.facts.length) li.append(el("ul", null, ...c.facts.map((x) => el("li", { text: x }))));
      li.append(el("button", { class: "lt-link lt-danger", type: "button", "aria-label": "Remove " + c.name, onclick: () => {
        if (window.confirm(`Remove ${c.name} from ${world.name}?`)) defineChange({ op: "removeCharacter", id: c.id }, `Removed ${c.name}.`);
      } }, "Remove"));
      return li;
    }) : [el("li", { class: "lt-none", text: "No characters. Add one below if you like." })]));
    for (const s of pane.querySelectorAll(".lt-r2")) s.hidden = true;
    const marks = world.marks || {};
    items(".lt-places", "places", "Place", (p) => [el("b", { text: p.name + (marks.at === p.id ? " · the party is here" : "") }),
      p.text ? el("span", { text: p.text }) : null, (p.links || []).length ? el("small", { text: "Paths to " + p.links.map((x) => placeName(x)).join(", ") }) : null],
    (world.places || []).length ? (() => { const li = el("li", { class: "lt-item lt-at" }); li.append(el("span", { text: "Move the party by hand" }), editBtn(li, { path: "at", label: "Place", type: "place", def: { label: "Place" }, value: marks.at || "" })); return li; })() : null);
    items(".lt-rels", "relations", "Relation", (r) => {
      const li = el("span", { class: "lt-relrow" }, el("b", { text: `${charName(r.a)} & ${charName(r.b)}` }), el("span", { text: `${r.label} ${r.value}` + (r.min != null || r.max != null ? ` (${r.min} to ${r.max})` : "") }));
      return [li];
    }, null, (r, li) => editBtn(li, { path: "rel." + r.id, label: `${charName(r.a)} & ${charName(r.b)} ${r.label}`, type: "int", def: { label: r.label, min: r.min, max: r.max }, value: r.value }));
    items(".lt-itemlist", "items", "Item", (x) => [el("b", { text: x.name + (x.qty !== 1 ? ` · ${x.qty}` : "") }), el("small", { text: !x.qty ? "None left" : !x.holder ? "In the pack" : world.characters.some((c) => c.id === x.holder) ? "With " + charName(x.holder) : "Lies " + holderName(x.holder) }), x.text ? el("span", { text: x.text }) : null],
      null, (x, li) => editBtn(li, { path: "item." + x.id, label: `${x.name} count`, type: "int", def: { label: x.name, min: 0 }, value: x.qty }));
    /* R14 Codex: the world's own kinds of thing and the entries of each. Traits are edited like stats: during play an
       edit is a recorded change, so it shows in the chronicle and undoes. */
    items(".lt-kinds", "kinds", "Kind", (k) => [el("b", { text: k.label + ` · ${(world.entities || []).filter((e) => e.kind === k.id).length} in the codex` }),
      k.text ? el("span", { text: k.text }) : null,
      (k.fields || []).length ? el("ul", { class: "lt-cstats" }, ...k.fields.map((f) => el("li", { class: "lt-cstat" }, el("span", { text: f.label }),
        el("small", { text: { int: "whole number", number: "number", string: "text", boolean: "yes / no", enum: f.options ? f.options.join(", ") : "choice" }[f.type] }),
        el("button", { class: "lt-link lt-danger", type: "button", "aria-label": `Remove ${f.label} from ${k.label}`, onclick: () => {
          if (window.confirm(`Remove ${f.label} from every ${k.label}? Turns already played stay in the chronicle.`)) defineChange({ op: "removeTrait", kind: k.id, id: f.id }, `Removed ${f.label}.`);
        } }, "Remove")))) : el("small", { text: "No traits yet." })]);
    items(".lt-codex", "entities", "Entity", (e) => {
      const k = (world.kinds || []).find((x) => x.id === e.kind) || { label: "?", fields: [] };
      return [el("b", { text: e.name }), el("small", { text: k.label + (e.place ? " · at " + placeName(e.place) : "") }), e.text ? el("span", { text: e.text }) : null,
        (k.fields || []).length ? el("ul", { class: "lt-cstats" }, ...k.fields.map((f) => {
          const s = el("li", { class: "lt-cstat" }, el("span", { text: f.label }), el("b", { text: show(e.values[f.id]) }));
          s.append(editBtn(s, { path: `ent.${e.id}.${f.id}`, label: `${e.name} ${f.label}`, type: f.type, def: { ...f, label: `${e.name} ${f.label}` }, value: e.values[f.id] }));
          return s;
        })) : null];
    });
    const actorName = (id) => { const a = world.characters.find((c) => c.id === id) || (world.entities || []).find((e) => e.id === id); return a ? a.name : id; };
    items(".lt-agendas", "agendas", "Agenda", (a) => [el("b", { text: `${actorName(a.who)}: ${a.goal}` + ((marks.over || []).includes(a.id) ? " · over" : "") }),
      el("small", { text: `Acts ${/^(every|while|on|each)\b/i.test(a.when) ? a.when : "when " + a.when}: ${a.then}` + (a.until ? ` · ends when ${a.until}` : "") }), a.text ? el("span", { text: a.text }) : null]);
    /* R31: each motive, whose it is, its state, and what its holder does for it */
    const moNow = E.motivesOf ? E.motivesOf(world) : [];
    items(".lt-motivelist", "motives", "Motive", (mo) => { const x = moNow.find((y) => y.id === mo.id) || { state: "open" };
      return [el("b", { text: `${actorName(mo.who)} ${mo.aim} ${mo.what}` + ({ open: "", quiet: " · set aside", met: " · ends next turn", ended: " · ended" }[x.state] || "") + (mo.weight > 1 ? ` · weight ${mo.weight}` : "") }),
        el("small", { text: (mo.does ? `Acts ${mo.when ? (/^(every|while|on|each)\b/i.test(mo.when) ? mo.when : "when " + mo.when) : "every turn"}: ${mo.does}` : "Acts only through what asks of it") + (mo.unless ? ` · set aside while ${mo.unless}` : "") }),
        mo.text ? el("span", { text: mo.text }) : null]; },
    null, (mo, li) => editBtn(li, { path: "motive." + mo.id, label: `${actorName(mo.who)} ${mo.aim} ${mo.what} (ended)`, type: "boolean", def: { label: `${mo.aim} ${mo.what}` }, value: (marks.ended || []).includes(mo.id) }));
    items(".lt-quests", "quests", "Quest", (q) => { const st = E.questState ? E.questState(world, world, q) : (marks.done || []).includes(q.id) ? "done" : "open";
      return [el("b", { text: q.title + (st === "open" ? "" : ` · ${st === "waiting" ? "not open yet" : st}`) }), el("small", { text: "Done when " + q.goal + (q.opens ? ` · opens when ${q.opens}` : "") + (q.closes ? ` · lost if ${q.closes}` : "") }), q.text ? el("span", { text: q.text }) : null]; });
    items(".lt-rules", "rules", "Rule", (r) => [el("b", { text: r.name + (r.once ? ((marks.spent || []).includes(r.id) ? " · once, spent" : " · once") : "") }), el("small", { text: `When ${r.when}: ${r.then}` }), r.text ? el("span", { text: r.text }) : null]);
    items(".lt-events", "events", "Event", (e) => [el("b", { text: e.title + (marks.pending === e.id ? " · waiting" : "") + (e.once ? ((marks.seen || []).includes(e.id) ? " · once, happened" : " · once") : "") }),
      el("small", { text: `${e.chance} in 100 each turn` + (e.when ? (E.isJourney && E.isJourney(e.when) ? " on the road" : ` while ${e.when}`) : "") + (e.then ? ` · then ${e.then}` : "") }),
      e.text ? el("span", { text: e.text }) : null, (e.choices || []).length ? el("small", { text: "Choices: " + e.choices.map((c) => c.label + (c.check ? ` (${c.check})` : "")).join(" · ") }) : null]);
    if ((world.rules || []).length || (world.events || []).length) $(".lt-sec-rules").hidden = false;
    /* R19 ripples: what can be learned (and whether it is), the standings with the deeds that move them, and how long ago
       each happening the world watches last took place. The author may correct a standing or what is known by hand, as
       a recorded edit; play can't. */
    items(".lt-knowledge", "knowledge", "Knowledge", (k) => [el("b", { text: k.name + ((marks.known || []).includes(k.id) ? " · known" : " · not yet") + (k.tellable ? " · can be told" : "") }),
      el("small", { text: k.learned ? "Learned when " + k.learned : "Learned through a rule, an event or a choice that says “learn " + k.name + "”" }), k.text ? el("span", { text: k.text }) : null,
      knownBy(k)],
    null, (k, li) => editBtn(li, { path: "known." + k.id, label: `${k.name} (known)`, type: "boolean", def: { label: k.name }, value: (marks.known || []).includes(k.id) }));
    items(".lt-standlist", "standings", "Standing", (sd) => [el("b", { text: `${standingLabel(sd)} ${sd.value}` + (typeof sd.min === "number" && typeof sd.max === "number" ? ` (${sd.min} to ${sd.max})` : "") }),
      (sd.deeds || []).length ? el("ul", { class: "lt-deedlist" }, ...sd.deeds.map((d) => el("li", null, el("span", { text: d.on }), " ", el("b", { class: d.by > 0 ? "lt-up" : "lt-down", text: signed(d.by) }), d.text ? el("small", { text: " " + d.text }) : null)))
        : el("small", { text: "Moves only by the world's own rules and events." })],
    null, (sd, li) => editBtn(li, { path: "stand." + sd.id, label: standingLabel(sd), type: "int", def: { label: standingLabel(sd), min: sd.min, max: sd.max }, value: sd.value }));
    /* R25 trade: each market's goods in the sheet's own lines, its restock and its price shifts */
    items(".lt-marketlist", "markets", "Market", (mk) => [el("b", { text: `Trade at ${standerName(mk.who)}` }),
      el("ul", { class: "lt-deedlist" }, ...(E.goodsLines ? E.goodsLines(world, mk).split("\n") : []).map((x) => el("li", { text: x }))),
      mk.restock ? el("small", { text: `Restocks ${restockWords(mk.restock)}` }) : null,
      (mk.prices || []).length && E.priceLines ? el("small", { text: "Prices: " + E.priceLines(world, mk).split("\n").join(" · ") }) : el("small", { text: "Prices stay as written." }),
      mk.text ? el("span", { text: mk.text }) : null]);
    const since = marks.time && Object.keys(marks.time).length && E.modelBrief ? (E.modelBrief(world, null).since || []) : [];
    $(".lt-since").replaceChildren(...since.map((x) => el("li", { class: "lt-item" }, el("b", { text: x.what }),
      el("small", { text: x.turns === 0 ? "this turn" : x.turns === 1 ? "1 turn ago" : `${x.turns} turns ago` }))));
    $(".lt-sec-since").hidden = !since.length;
    /* R24: the kinds of promise this world keeps (what keeping and breaking one does) and every promise it records */
    items(".lt-promisekinds", "promiseKinds", "PromiseKind", (k) => [el("b", { text: k.name }),
      el("small", { text: (k.kept ? `Kept: ${k.kept}` : "Kept: nothing follows but the record") + " · " + (k.broken ? `Broken: ${k.broken}` : "Broken: nothing follows but the record") }),
      k.text ? el("span", { text: k.text }) : null]);
    const vows = (world.promiseKinds || []).length && E.promisesOf ? E.promisesOf(world) : [];
    $(".lt-vowlist").replaceChildren(...vows.map((v) => el("li", { class: "lt-item lt-vow-" + v.state },
      el("b", { text: `${v.who.charAt(0).toUpperCase() + v.who.slice(1)} to ${v.toName}: ${v.words}` }),
      el("small", { text: (v.state === "open" ? `Open, due turn ${v.due}` : `${v.state === "kept" ? "Kept" : "Broken"}${Number.isInteger(v.at) && v.at >= 1 ? " on turn " + v.at : ""}`) + ` · kept when ${v.cond} · ${v.kindName}` }))));
    if ((world.promiseKinds || []).length) $(".lt-sec-promises").hidden = false;
    /* R26: each law or custom, who holds it, what it forbids or expects, where, when it is seen and what follows */
    items(".lt-lawlist", "laws", "Law", (l) => { const sc = (l.at || []).map((x) => placeName(x));
      return [el("b", { text: l.name + ((marks.broke || {})[l.id] !== undefined ? ` · broken on turn ${marks.broke[l.id]}` : "") + ((marks.honoured || []).includes(l.id) ? " · honoured here" : "") }),
        el("small", { text: `Held by ${l.who ? standerName(l.who) : "the whole world"}${sc.length ? " · applies at " + sc.join(", ") : ""} · ${l.forbids ? "forbids" : "expects"} ${(l.forbids || l.expects).join("; ")}` + (l.witness ? ` · seen only when ${l.witness}` : "") }),
        el("small", { text: (l.broken ? `Broken: ${l.broken}` : "Broken: nothing follows but the record") + (l.expects ? " · " + (l.honoured ? `Honoured: ${l.honoured}` : "Honoured: nothing follows but the record") : "") }),
        l.text ? el("span", { text: l.text }) : null]; });
    /* R27: each environment track with its states and how it moves on; the author may set it by hand, as a recorded edit */
    const envNow = E.environmentOf ? E.environmentOf(world) : [];
    items(".lt-tracks", "tracks", "Track", (t) => { const x = envNow.find((y) => y.id === t.id) || { now: "", moves: [] };
      return [el("b", { text: `${t.name} · ${x.now}` + (t.kind === "table" ? " · drawn by weight" : " · a cycle") }),
        el("ul", { class: "lt-deedlist" }, ...(E.stateLines ? E.stateLines(t).split("\n") : t.states.map((y) => y.name)).map((l) => el("li", { text: l }))),
        el("small", { text: "Moves on: " + x.moves.join(", ") }), t.text ? el("span", { text: t.text }) : null]; },
    null, (t, li) => editBtn(li, { path: "env." + t.id, label: t.name, type: "enum", def: { label: t.name, options: t.states.map((y) => y.name) }, value: (t.states.find((y) => y.id === t.state) || {}).name }));
    renderDefs();
    const add = $(".lt-addfield");
    if (!add.firstChild) {
      const row = fieldRow(), err = el("p", { class: "lt-err", role: "alert" });
      const form = el("form", { class: "lt-addform", novalidate: true }, row, el("button", { class: "btn small", type: "submit" }, "Add field"), err);
      row.querySelector(".lt-x").remove();
      form.addEventListener("submit", (ev) => {
        ev.preventDefault();
        defineChange({ op: "addField", field: readRow(row) }).then((r) => {
          if (r && r.ok) { row.querySelectorAll("input").forEach((i) => { i.value = ""; }); err.textContent = ""; say(`Added ${world.fields[world.fields.length - 1].label}.`); }
          else err.textContent = r ? r.error : (failed && failed.error) || "Not saved.";
        });
      });
      add.append(form);
    }
    const rn = $(".lt-rename");
    rn.elements.name.value = world.name; rn.elements.premise.value = world.premise;
  }
  /* one list of a world collection, with Edit (into the matching form) and Remove */
  function items(sel, key, kind, body, extra, valueBtn) {
    const ul = $(sel), list = world[key] || [];
    ul.replaceChildren();
    if (!list.length) return;
    ul.closest(".lt-sec").hidden = false;
    for (const it of list) {
      const li = el("li", { class: "lt-item", "data-id": it.id }, ...body(it).filter(Boolean));
      const name = key === "standings" ? standingLabel(it) : key === "markets" ? `trade at ${standerName(it.who)}` : key === "motives" ? `${actorOf(it.who)} ${it.aim} ${it.what}` : it.name || it.title || it.label;
      li.append(el("span", { class: "lt-fb" },
        valueBtn ? valueBtn(it, li) : null,
        el("button", { class: "lt-link", type: "button", "aria-label": `Change ${kind.toLowerCase()} ${name}`, onclick: () => openDef(kind, it) }, valueBtn ? "Redefine" : "Edit"),
        el("button", { class: "lt-link lt-danger", type: "button", "aria-label": `Remove ${kind.toLowerCase()} ${name}`, onclick: () => {
          if (window.confirm(`Remove “${name}” from ${world.name}?`)) defineChange({ op: "remove" + kind, id: it.id }, `Removed ${name}.`);
        } }, "Remove")));
      ul.append(li);
    }
    if (extra) ul.append(extra);
  }

  /* ---------- defining places, stats, bonds, rules, events, quests and the look (MYTHOS-01, flagship) ---------- */
  const DEFS = [
    { kind: "Stat", title: "Add a character stat", fields: [], note: "Every character gets this stat. Checks roll a d20 plus it: check Wits vs 12." },
    { kind: "Place", title: "Add a place", fields: [
      { k: "name", label: "Name", max: 80, ph: "Glass Reef" },
      { k: "text", label: "What it's like", area: true, max: 1000, wide: true, ph: "The water turns green and still." },
      { k: "links", label: "Paths to (place names, comma separated)", wide: true, max: 600, ph: "Gull Dock" }] },
    { kind: "Relation", title: "Add a bond", fields: [
      { k: "a", label: "Between", chars: true }, { k: "b", label: "and", chars: true },
      { k: "label", label: "Called", max: 40, ph: "Trust" }, { k: "value", label: "Starts at", ph: "0", num: true },
      { k: "min", label: "Lowest", ph: "-10", num: true }, { k: "max", label: "Highest", ph: "10", num: true }] },
    { kind: "Rule", title: "Add a rule", note: "Rules run after every turn, in order. When: every turn, every 3 turns, every journey, while Food <= 0, Food <= 0 (the turn it becomes true), at Ember Isle, Lantern, fact: The seal broke.", fields: [
      { k: "name", label: "Name", max: 80, ph: "Hunger" },
      { k: "when", label: "When", max: 200, ph: "every turn" },
      { k: "then", label: "Then", max: 500, wide: true, ph: "Food -1; Mara and Ilo Trust -1" },
      { k: "text", label: "What the story says (optional)", area: true, max: 500, wide: true, ph: "The crew goes hungry." },
      { k: "once", label: "Only once", check: true }] },
    { kind: "Event", title: "Add an event", note: "Each turn without a waiting event, fate rolls d100 against the chances of the events that can happen. Only while “on a journey” keeps an event to the road. Choices may roll a check.", fields: [
      { k: "title", label: "Title", max: 80, ph: "Squall" },
      { k: "chance", label: "Chance in 100", num: true, ph: "20" },
      { k: "text", label: "What happens", area: true, max: 500, wide: true, ph: "Black clouds roll in." },
      { k: "when", label: "Only while (optional)", max: 200, ph: "at Glass Reef" },
      { k: "then", label: "Then, at once (optional)", max: 500, ph: "Food +2" },
      { k: "once", label: "Only once", check: true }], choices: true },
    { kind: "Item", title: "Add an item", note: "Turns can then say: get the Lantern, use the Lantern, drop the Lantern (it stays where the party is), give the Lantern to Mara. Rules and quests can ask “has Lantern” or “Mara has Lantern”.", fields: [
      { k: "name", label: "Name", max: 40, ph: "Lantern" },
      { k: "qty", label: "How many", num: true, ph: "1" },
      { k: "holder", label: "Where it starts (a name or a place; empty is the pack)", max: 80, wide: true, ph: "Glass Reef" },
      { k: "text", label: "What it is (optional)", area: true, max: 1000, wide: true, ph: "Brass, dented, still bright." }] },
    { kind: "Quest", title: "Add a quest", fields: [
      { k: "title", label: "Title", max: 80, ph: "Make landfall" },
      { k: "goal", label: "Done when", max: 200, ph: "at Ember Isle" },
      { k: "opens", label: "Opens when (optional; hidden until then)", max: 200, ph: "fact: The map was found" },
      { k: "closes", label: "Lost if, first (optional)", max: 200, ph: "fact: The ship sailed without us" },
      { k: "text", label: "What it's about (optional)", area: true, max: 500, wide: true, ph: "Find solid ground." }] },
    { kind: "Kind", title: "Add a kind to the codex", note: "A kind is anything this world has several of: guilds, moons, laws, ships, gods. Nothing is here until you add it.", fields: [
      { k: "label", label: "Name", max: 40, ph: "Guild" },
      { k: "text", label: "What it is (optional)", area: true, max: 1000, wide: true, ph: "Those who hold a trade in the harbor." }] },
    { kind: "Trait", title: "Add a trait to a kind", note: "Every entry of that kind gets this trait. Rules and turns can then use it: Netmenders Standing -1, or when Netmenders Standing <= -2.", fields: [{ k: "kind", label: "On the kind", kinds: true, wide: true }] },
    { kind: "Entity", title: "Add an entry to the codex", fields: [
      { k: "kind", label: "Kind", kinds: true },
      { k: "name", label: "Name", max: 40, ph: "Netmenders" },
      { k: "place", label: "Where it is (a place, optional)", max: 80, ph: "Salt Quay" },
      { k: "text", label: "What it is (optional)", area: true, max: 1000, wide: true, ph: "Old hands who mend the fleet's nets." }] },
    { kind: "Agenda", title: "Add a pursuit (meanwhile)", note: "Someone in this world wants something and works at it between your turns. Each time they act, the turn's story names them and the changes are in the preview you confirm. It ends for good once “Ends when” is true.", fields: [
      { k: "who", label: "Who pursues it", actors: true },
      { k: "goal", label: "Goal", max: 120, ph: "Own the harbor" },
      { k: "when", label: "When they act", max: 200, ph: "every 2 turns" },
      { k: "then", label: "What they do", max: 500, wide: true, ph: "Chainwardens Hold +1" },
      { k: "until", label: "Ends when (optional)", max: 200, ph: "Chainwardens Hold >= 3" },
      { k: "text", label: "What the story says (optional)", area: true, max: 500, wide: true, ph: "tighten their grip on the harbor chain" }] },
    { kind: "Motive", title: "Add a motive", note: "What someone wants or fears: an item (wants The Lock key), something to learn (wants to learn The sluice hours) or a condition (fears Tollkeepers standing <= -2). In its words a bare “knows …” or “has …” is that person's. It ends for good, with a line in the story, once it comes about; conditions can ask “Orrin wants The Lock key”. With “What they do” they act on it, at most once a turn, by the world's own draw (weighted), and the story names who and why.", fields: [
      { k: "who", label: "Whose", actors: true },
      { k: "aim", label: "Wants or fears", opts: [["wants", "wants"], ["fears", "fears"]] },
      { k: "what", label: "What", max: 200, wide: true, ph: "The Lock key" },
      { k: "unless", label: "Set aside while (optional)", max: 200, wide: true, ph: "knows The sluice hours" },
      { k: "does", label: "What they do (optional)", max: 500, wide: true, ph: "Orrin tells Sefa about The sluice hours" },
      { k: "when", label: "When they act (optional)", max: 200, ph: "every 2 turns" },
      { k: "weight", label: "Weight (1 to 9)", ph: "1", num: true },
      { k: "text", label: "What the story says (optional)", area: true, max: 500, wide: true, ph: "Orrin leans in and lowers their voice" }] },
    { kind: "Knowledge", title: "Add something to learn", note: "Something the party can come to know: a secret, a name, a way through. It is learned only through the world itself: a rule, an event or a choice whose Then says “learn The Tide's Hour”, or the first turn “Learned when” is true (a discovery). A turn that just says so is refused. Conditions can then ask “knows …”, “doesn't know …” and “turns since learning … >= 3”. A person can know it too: a Then that says “Sefa learns The Tide's Hour”, or a turn where someone who knows it tells them (“Mara tells Sefa about The Tide's Hour”); ask “Sefa knows …”. Ticked “Can be told to the party”, someone who knows it can tell the party too, where the party is (“Mara tells the party about The Tide's Hour”, or the turn “ask Mara about The Tide's Hour”), and “turns since telling the party about … >= 2” counts from then.", fields: [
      { k: "name", label: "Name", max: 80, ph: "The Tide's Hour" },
      { k: "learned", label: "Learned when (optional, a discovery)", max: 200, wide: true, ph: "Old Shrine remembers prayed" },
      { k: "text", label: "What the party learns (optional)", area: true, max: 1000, wide: true, ph: "The causeway opens at the slack." },
      { k: "tellable", label: "Can be told to the party", check: true }] },
    { kind: "Standing", title: "Add a standing", note: "How a place or a codex entry regards the party. It moves only by the deeds you name, one per line with how far, read from what each turn records: taking from <place>, <place or name> remembers <words>, choosing <choice>, completing <quest>, losing <quest>, arriving at <place>, leaving <place>, resting or resting at <place>, learning <something>, or an event's title. What the story says can follow a dash. Rules, events and quests can ask “Old Shrine standing >= 2”; a turn can't move it by saying so.", fields: [
      { k: "who", label: "Held by", standers: true },
      { k: "label", label: "Called (optional)", max: 40, ph: "standing" },
      { k: "value", label: "Starts at", ph: "0", num: true },
      { k: "min", label: "Lowest", ph: "-10", num: true }, { k: "max", label: "Highest", ph: "10", num: true },
      { k: "deeds", label: "Deeds that move it, one per line", area: true, max: 2000, wide: true, ph: "taking from Old Shrine: -2\nchoosing Tell the truth: +1 — Word gets around." }] },
    { kind: "PromiseKind", title: "Add a kind of promise", note: "Once this world has a kind of promise, a turn can make one: “Mara promises Sefa to bring the Ledger page by turn 6”, “promise Harbor Watch that Harbor Watch standing >= 2 within 3 turns”, or “… as an Oath” for a kind other than the first. A rule, an event or a choice can make one the same way. Each turn the world keeps a promise when its condition holds, and counts it broken when its turn ends without it. Only what you write here follows, in the world's own words, with {to} for the one promised and {by} for the one who promised. Rules, events and quests can ask “kept a promise to Sefa”, “broke a promise to Sefa” or “owes a promise to Sefa”.", fields: [
      { k: "name", label: "Name", max: 40, ph: "Word" },
      { k: "kept", label: "When kept (optional)", max: 500, wide: true, ph: "{by} and {to} Trust +1" },
      { k: "broken", label: "When broken (optional)", max: 500, wide: true, ph: "{by} and {to} Trust -2; {to} remembers: {by} broke the promise" },
      { k: "text", label: "What it means (optional)", area: true, max: 500, wide: true, ph: "Given lightly, remembered long." }] },
    { kind: "Market", title: "Add trade to a place", note: "What a place or a codex entry (a merchant, a guild) sells and buys, priced in this world's own numbers and items: there is no built-in money. One good per line, such as “sells Lamp oil for 2 Coin” or “buys Ledger page for 3 Coin”, with “, stock 3” if it can run out. Turns can then say “buy Lamp oil at Market”, “sell the Ledger page” or “trade 2 Coin for Lamp oil”; the party has to be there and able to pay. Prices move only by lines you write, such as “price -1 when Market standing >= 2”.", fields: [
      { k: "who", label: "Kept by", standers: true },
      { k: "goods", label: "Goods, one per line", area: true, max: 2000, wide: true, ph: "sells Lamp oil for 2 Coin, stock 3\nbuys Ledger page for 3 Coin" },
      { k: "restock", label: "Restocks (optional)", max: 200, ph: "every 3 turns" },
      { k: "prices", label: "Price shifts (optional), one per line", area: true, max: 1000, wide: true, ph: "price -1 when Market standing >= 2" },
      { k: "text", label: "What the story says (optional)", area: true, max: 500, wide: true, ph: "Stalls under oilcloth; lamps swing in the wind." }] },
    { kind: "Law", title: "Add a law or custom", note: "What a place, a codex entry (a guild, a temple) or the whole world forbids or expects, named by deeds, one to a line: taking from <place>, arriving at <place>, leaving <place>, choosing <choice>, resting at <place>, trading at <place>, learning <something>, completing <quest>, breaking a promise, or an event's title. It applies where its holder is, or at the places you name. A law that forbids is broken by doing any of them there; a custom that expects is honoured by doing one during a stay, and broken by leaving without it. Only what you write follows. Rules, pursuits, events and quests can then ask “Shrine Law is broken” or “turns since breaking Shrine Law >= 2”, and a standing can move on “breaking Shrine Law”.", fields: [
      { k: "name", label: "Name", max: 40, ph: "Shrine Law" },
      { k: "who", label: "Held by", holders: true },
      { k: "rule", label: "It", options: [["forbids", "forbids"], ["expects", "expects"]] },
      { k: "deeds", label: "Deeds, one per line", area: true, max: 1200, wide: true, ph: "taking from Old Shrine" },
      { k: "at", label: "Applies at (optional; place names, comma separated)", max: 600, wide: true, ph: "Old Shrine" },
      { k: "witness", label: "Seen only when (optional)", max: 200, wide: true, ph: "not Night" },
      { k: "broken", label: "When broken (optional)", max: 500, wide: true, ph: "Keepers Wrath +2; fact: The keepers bar the gate" },
      { k: "honoured", label: "When honoured (optional; customs that expect)", max: 500, wide: true, ph: "Coin +1" },
      { k: "text", label: "What it means (optional)", area: true, max: 500, wide: true, ph: "Nothing leaves the shrine but prayer." }] },
    { kind: "Track", title: "Add an environment track", note: "Something about this world that changes by itself, in its own terms: a time of day, a season, a weather, a tide. A cycle goes through its states in order; a table draws the next one by weight. One state per line, such as “Night, lasts 4, cue light.mood tone=dark — Night falls.”: how many turns it lasts, its weight in a table, and the weather, light, scenery or sound it shows (only cues the registry lists). It moves on with time (“Each state lasts”), on a journey or a rest that takes longer, at the moments you name (“on rest”, “every journey”, “every 3 turns”, “while at Sea”), and when a rule, event or choice says “advance Tide” or “Weather turns to Storm”. Conditions can then ask “Weather is Storm”. A turn can't change it by saying so.", fields: [
      { k: "name", label: "Name", max: 40, ph: "Time of day" },
      { k: "kind", label: "How it moves", opts: [["cycle", "A cycle, in order"], ["table", "A table, drawn by weight"]] },
      { k: "states", label: "States, one per line", area: true, max: 2000, wide: true, ph: "Dawn, cue light.mood tone=warm — The sky pales.\nDay\nDusk, lasts 1\nNight, lasts 3, cue light.mood tone=dark — Night falls." },
      { k: "every", label: "Each state lasts (turns, optional)", num: true, ph: "2" },
      { k: "journey", label: "A journey takes (turns, optional)", num: true, ph: "3" },
      { k: "rest", label: "A rest takes (turns, optional)", num: true, ph: "4" },
      { k: "on", label: "Also moves on (optional, one per line)", area: true, max: 800, wide: true, ph: "on rest" },
      { k: "start", label: "Starts at (optional, a state)", max: 40, ph: "Dawn" },
      { k: "text", label: "What it is (optional)", area: true, max: 500, wide: true, ph: "The long days of the coast." }] },
    { kind: "Look", title: "Light, scenery, weather and sound", note: "Cues come from the capability registry. Planned ones stand in with their fallback until their engine arrives, or wait silently if they have none. The look never changes the world itself." },
  ];
  const defForms = new Map();
  function choiceRow(c = {}) {
    return el("fieldset", { class: "lt-crow" }, el("legend", { class: "lt-sr", text: "Choice" }),
      el("label", null, "Choice", el("input", { name: "c-label", maxlength: "80", placeholder: "Reef the sails", value: c.label || "" })),
      el("label", null, "Check (optional)", el("input", { name: "c-check", maxlength: "200", placeholder: "Wits vs 12", value: c.check || "" })),
      el("label", null, "Then", el("input", { name: "c-then", maxlength: "500", placeholder: "fact: The sails held", value: c.then || "" })),
      el("label", null, "Else (on a failed check)", el("input", { name: "c-else", maxlength: "500", placeholder: "Hull -3", value: c.else || "" })));
  }
  /* R19: the conditions and effects this world's own ripples offer, named from what it has, for the forms that use them.
     Empty (and hidden) in a world with no knowledge, no standing and nothing that happens (no quest, place or event). */
  function rippleHint(kind) {
    const k = (world.knowledge || [])[0], sd = (world.standings || [])[0];
    const happening = k ? `learning ${k.name}` : (world.quests || [])[0] ? `completing ${world.quests[0].title}` : (world.places || [])[0] ? `leaving ${world.places[0].name}` : (world.events || [])[0] ? world.events[0].title : "";
    const asks = [];
    if (k && kind !== "Knowledge") asks.push(`knows ${k.name}`, `doesn't know ${k.name}`);
    if (sd) asks.push(`${standingLabel(sd)} >= 1`);
    if (happening) asks.push(`turns since ${happening} >= 3`);
    const owed = (world.promiseKinds || []).length ? (world.characters[0] || (world.places || [])[0] || (world.entities || [])[0]) : null;
    if (owed) asks.push(`kept a promise to ${owed.name}`, `broke a promise to ${owed.name}`);
    const law = (world.laws || [])[0];
    if (law) asks.push(`${law.name} is broken`, `turns since breaking ${law.name} >= 2`); /* R26 */
    const tk = (world.tracks || [])[0]; /* R27 */
    if (tk) asks.push(`${tk.name} is ${tk.states[tk.states.length - 1].name}`);
    if (!asks.length) return "";
    const then = k && kind !== "Quest" && kind !== "Knowledge" ? ` ${kind === "Event" ? "Then, or a choice's Then," : kind === "Agenda" ? "What they do" : "Then"} can say “learn ${k.name}”.` : "";
    const moves = tk && kind !== "Quest" && kind !== "Knowledge" ? ` It can say “advance ${tk.name}” or “${tk.name} turns to ${tk.states[0].name}”.` : "";
    return `This world can also ask: ${asks.map((x) => `“${x}”`).join(", ")}.${then}${moves}`;
  }
  function renderDefs() {
    const box = $(".lt-defs");
    if (!box.firstChild) for (const d of DEFS) box.append(buildDef(d));
    for (const [kind, f] of defForms) {
      f.det.hidden = (kind === "Relation" && world.characters.length < 2) || (kind === "Look" && !REG) || ((kind === "Trait" || kind === "Entity") && !(world.kinds || []).length);
      if (kind === "Agenda") f.det.hidden = !world.characters.length && !(world.entities || []).length;
      if (kind === "Motive") f.det.hidden = !world.characters.length && !(world.entities || []).length; /* R31 */
      if (kind === "Standing") f.det.hidden = !(world.places || []).length && !(world.entities || []).length;
      if (kind === "PromiseKind") f.det.hidden = !world.characters.length && !(world.places || []).length && !(world.entities || []).length;
      if (kind === "Market") {
        /* R25: trade needs somewhere (or someone) to keep it and something countable to deal in */
        const things = world.fields.filter((x) => x.type === "int" || x.type === "number").map((x) => x.label).concat((world.items || []).map((x) => x.name));
        f.det.hidden = (!(world.places || []).length && !(world.entities || []).length) || !things.length;
        const g = f.form.elements.goods, keeper = ((world.places || [])[0] || (world.entities || [])[0] || { name: "Market" }).name;
        if (g && things.length) g.placeholder = things.length > 1 ? `sells ${things[1]} for 2 ${things[0]}, stock 3\nbuys ${things[things.length - 1]} for 1 ${things[0]}` : `buys ${things[0]} for 1 ${things[0]}`;
        if (f.form.elements.prices) f.form.elements.prices.placeholder = (world.standings || []).length ? `price -1 when ${standingLabel(world.standings[0])} >= 2` : `price +1 when at ${keeper}`;
      }
      if (kind === "Law") f.det.hidden = !["places", "entities", "quests", "events", "knowledge", "markets", "promiseKinds"].some((k) => (world[k] || []).length); /* R26: a deed has to name something */
      for (const sel of f.form.querySelectorAll("select[data-holders]")) {
        const v = sel.value;
        sel.replaceChildren(el("option", { value: "", text: "The whole world" }), ...(world.places || []).concat(world.entities || []).map((x) => el("option", { value: x.name, text: x.name })));
        if ([...sel.options].some((o) => o.value === v)) sel.value = v;
      }
      for (const sel of f.form.querySelectorAll("select[data-standers]")) {
        const v = sel.value;
        sel.replaceChildren(...(world.places || []).concat(world.entities || []).map((x) => el("option", { value: x.name, text: x.name })));
        if ([...sel.options].some((o) => o.value === v)) sel.value = v;
      }
      if (f.hint) { const h = rippleHint(kind); f.hint.textContent = h; f.hint.hidden = !h; }
      for (const sel of f.form.querySelectorAll("select[data-actors]")) {
        const v = sel.value;
        sel.replaceChildren(...world.characters.concat(world.entities || []).map((a) => el("option", { value: a.id, text: a.name })));
        if ([...sel.options].some((o) => o.value === v)) sel.value = v;
      }
      for (const sel of f.form.querySelectorAll("select[data-kinds]")) {
        const v = sel.value;
        sel.replaceChildren(...(world.kinds || []).map((k) => el("option", { value: k.id, text: k.label })));
        if ([...sel.options].some((o) => o.value === v)) sel.value = v;
      }
      for (const sel of f.form.querySelectorAll("select[data-chars]")) {
        const v = sel.value;
        sel.replaceChildren(...world.characters.map((c) => el("option", { value: c.name, text: c.name })));
        if ([...sel.options].some((o) => o.value === v)) sel.value = v; else if (sel.dataset.k === "b" && sel.options[1]) sel.selectedIndex = 1;
      }
      if (kind === "Look") renderLook(f);
    }
  }
  function buildDef(d) {
    const err = el("p", { class: "lt-err", role: "alert" }), form = el("form", { class: "lt-grid lt-defform", novalidate: true, "data-kind": d.kind });
    let statRow = null, choices = null;
    if (d.note) form.append(el("p", { class: "lt-fine wide", text: d.note }));
    if (d.kind === "Stat") { statRow = fieldRow({ type: "int" }); statRow.querySelector(".lt-x").remove(); statRow.classList.add("wide"); form.append(statRow); }
    for (const f of d.fields || []) {
      let ctl;
      if (f.kinds) ctl = el("select", { name: f.k, "data-kinds": "1" });
      else if (f.actors) ctl = el("select", { name: f.k, "data-actors": "1" });
      else if (f.standers) ctl = el("select", { name: f.k, "data-standers": "1" });
      else if (f.holders) ctl = el("select", { name: f.k, "data-holders": "1" });
      else if (f.options) ctl = el("select", { name: f.k }, ...f.options.map(([v, t]) => el("option", { value: v, text: t })));
      else if (f.chars) ctl = el("select", { name: f.k, "data-chars": "1", "data-k": f.k });
      else if (f.opts) ctl = el("select", { name: f.k }, ...f.opts.map((o) => el("option", { value: o[0], text: o[1] })));
      else if (f.check) ctl = el("input", { type: "checkbox", name: f.k });
      else if (f.area) ctl = el("textarea", { name: f.k, rows: "2", maxlength: String(f.max), placeholder: f.ph });
      else ctl = el("input", { name: f.k, maxlength: String(f.max || 12), placeholder: f.ph, inputmode: f.num ? "decimal" : null });
      form.append(el("label", { class: (f.wide ? "wide" : "") + (f.check ? " lt-checkl" : "") }, f.label, ctl));
    }
    if (d.kind === "Trait") { statRow = fieldRow({ type: "int" }); statRow.querySelector(".lt-x").remove(); statRow.classList.add("wide"); form.append(statRow); }
    if (d.choices) {
      choices = el("div", { class: "lt-crows wide" });
      form.append(el("p", { class: "lt-h3 wide", text: "Choices (optional, up to 4)" }), choices,
        el("button", { class: "btn quiet small", type: "button", onclick: () => { if (choices.children.length < 4) choices.append(choiceRow()); } }, "Add a choice"));
      choices.append(choiceRow(), choiceRow());
    }
    const lookBox = d.kind === "Look" ? el("div", { class: "lt-look wide" }) : null;
    if (lookBox) form.append(lookBox);
    const submit = el("button", { class: "btn small", type: "submit" }, d.kind === "Look" ? "Add this cue" : d.title.replace(/^Add an? /, "Add "));
    const cancel = el("button", { class: "btn quiet small", type: "button", hidden: true, onclick: () => resetDef(d.kind) }, "Cancel");
    form.append(el("div", { class: "lt-acts wide" }, cancel, submit), err);
    const sum = el("summary", { class: "lt-h3", text: d.title }), det = el("details", { class: "lt-sec lt-define", "data-def": d.kind }, sum, form);
    /* what this world's ripples let a condition ask, filled in by renderDefs only once the world has them */
    const hint = ["Rule", "Event", "Quest", "Agenda", "Knowledge"].includes(d.kind) ? el("p", { class: "lt-fine wide lt-ripple-hint", hidden: true }) : null;
    if (hint) form.insertBefore(hint, form.querySelector(".lt-acts"));
    const f = { d, det, form, err, submit, cancel, sum, statRow, choices, lookBox, hint, editing: null };
    defForms.set(d.kind, f);
    form.addEventListener("submit", (ev) => { ev.preventDefault(); submitDef(f); });
    return det;
  }
  function resetDef(kind) {
    const f = defForms.get(kind);
    f.form.reset(); f.editing = null; f.err.textContent = "";
    f.sum.textContent = f.d.title; f.submit.textContent = kind === "Look" ? "Add this cue" : f.d.title.replace(/^Add an? /, "Add "); f.cancel.hidden = true;
    for (const s of f.form.querySelectorAll("select[data-chars], select[data-kinds], select[data-standers]")) s.disabled = false;
    if (f.choices) f.choices.replaceChildren(choiceRow(), choiceRow());
    if (f.statRow) { f.statRow.querySelector("[name=type]").disabled = false; }
    if (kind === "Look") renderLook(f);
  }
  /* opens a collection item in its form for changing (an update keeps its id, so rules and history stay joined to it) */
  function openDef(kind, it) {
    const f = defForms.get(kind);
    if (!f) return;
    resetDef(kind);
    f.editing = it.id;
    const set = (k, v) => { const c = f.form.elements[k]; if (c) { if (c.type === "checkbox") c.checked = !!v; else c.value = v == null ? "" : String(v); } };
    if (kind === "Place") { set("name", it.name); set("text", it.text); set("links", (it.links || []).map((x) => placeName(x)).join(", ")); }
    if (kind === "Relation") { set("a", charName(it.a)); set("b", charName(it.b)); set("label", it.label); set("value", it.value); set("min", it.min); set("max", it.max); for (const s of f.form.querySelectorAll("select[data-chars]")) s.disabled = true; }
    if (kind === "Rule") { set("name", it.name); set("when", it.when); set("then", it.then); set("text", it.text); set("once", it.once); }
    if (kind === "Event") { set("once", it.once); set("title", it.title); set("chance", it.chance); set("text", it.text); set("when", it.when); set("then", it.then); f.choices.replaceChildren(...(it.choices || []).map(choiceRow)); if (!f.choices.children.length) f.choices.append(choiceRow()); }
    if (kind === "Quest") { set("title", it.title); set("goal", it.goal); set("opens", it.opens); set("closes", it.closes); set("text", it.text); }
    if (kind === "Kind") { set("label", it.label); set("text", it.text); }
    if (kind === "Motive") { set("who", it.who); set("aim", it.aim); set("what", it.what); set("unless", it.unless); set("does", it.does); set("when", it.when); set("weight", it.weight); set("text", it.text); } /* R31 */
    if (kind === "Agenda") { set("who", it.who); set("goal", it.goal); set("when", it.when); set("then", it.then); set("until", it.until); set("text", it.text); }
    if (kind === "Entity") { set("kind", it.kind); set("name", it.name); set("place", it.place ? placeName(it.place) : ""); set("text", it.text); for (const s of f.form.querySelectorAll("select[data-kinds]")) s.disabled = true; }
    if (kind === "Knowledge") { set("name", it.name); set("learned", it.learned); set("text", it.text); set("tellable", it.tellable); }
    if (kind === "PromiseKind") { set("name", it.name); set("kept", it.kept); set("broken", it.broken); set("text", it.text); }
    if (kind === "Law") { set("name", it.name); set("who", it.who ? standerName(it.who) : ""); set("rule", it.expects ? "expects" : "forbids"); set("deeds", (it.forbids || it.expects || []).join("\n"));
      set("at", (it.at || []).map((x) => placeName(x)).join(", ")); set("witness", it.witness); set("broken", it.broken); set("honoured", it.honoured); set("text", it.text); }
    if (kind === "Standing") {
      set("who", standerName(it.who)); set("label", it.label); set("value", it.value); set("min", it.min); set("max", it.max);
      set("deeds", E.deedLines ? E.deedLines(it.deeds) : "");
      for (const s of f.form.querySelectorAll("select[data-standers]")) s.disabled = true;
    }
    if (kind === "Market") {
      set("who", standerName(it.who)); set("goods", E.goodsLines ? E.goodsLines(world, it) : ""); set("restock", it.restock);
      set("prices", E.priceLines ? E.priceLines(world, it) : ""); set("text", it.text);
      for (const s of f.form.querySelectorAll("select[data-standers]")) s.disabled = true;
    }
    if (kind === "Track") { set("name", it.name); set("kind", it.kind); set("states", E.stateLines ? E.stateLines(it) : ""); set("every", it.every); set("journey", it.journey); set("rest", it.rest); set("on", (it.on || []).join("\n")); set("text", it.text); }
    if (kind === "Item") { set("name", it.name); set("qty", it.qty); set("holder", it.holder ? (world.characters.find((c) => c.id === it.holder) || {}).name || placeName(it.holder) : ""); set("text", it.text); }
    f.sum.textContent = `Change ${kind === "Standing" ? standingLabel(it) : kind === "Market" ? "trade at " + standerName(it.who) : kind === "Motive" ? `${actorOf(it.who)} ${it.aim} ${it.what}` : it.name || it.title || it.label}`;
    f.submit.textContent = "Save changes"; f.cancel.hidden = false;
    f.det.open = true;
    if (narrow() && !sheet) openSheet();
    f.det.scrollIntoView({ block: "start", behavior: still() ? "auto" : "smooth" });
    (f.form.querySelector("input:not([type=checkbox]), textarea") || f.form).focus({ preventScroll: true });
  }
  function submitDef(f) {
    const kind = f.d.kind, fd = new FormData(f.form);
    let change;
    if (kind === "Stat") change = { op: "addStat", stat: readRow(f.statRow) };
    else if (kind === "Trait") change = { op: "addTrait", kind: String(fd.get("kind") || ""), trait: readRow(f.statRow) };
    else if (kind === "Kind" || kind === "Entity") {
      const item = {};
      for (const x of f.d.fields) if (!(f.editing && x.k === "kind")) item[x.k] = fd.get(x.k) == null ? "" : String(fd.get(x.k));
      const key = kind === "Kind" ? "kind" : "entity";
      change = f.editing ? { op: "update" + kind, id: f.editing, [key]: item } : { op: "add" + kind, [key]: item };
    }
    else if (kind === "Look") { change = lookChange(f); if (!change) return; }
    else {
      const item = {};
      for (const x of f.d.fields || []) item[x.k] = x.check ? fd.get(x.k) === "on" : (fd.get(x.k) == null ? "" : fd.get(x.k));
      if (kind === "Relation" && f.editing) { delete item.a; delete item.b; }
      if (kind === "Market" && f.editing) delete item.who;   // who keeps a market stays; remove it and add another to move it
      if (kind === "Standing") {
        if (f.editing) delete item.who;   // who holds a standing stays; remove it and add another to move it
        const d = E.readDeedLines ? E.readDeedLines(item.deeds) : { deeds: String(item.deeds || "").split(/\n+/).filter((x) => x.trim()) };
        if (d.error) { f.err.textContent = d.error; return; }
        item.deeds = d.deeds;
      }
      if (kind === "Event") item.choices = [...f.choices.children].map((r) => ({ label: r.querySelector("[name=c-label]").value, check: r.querySelector("[name=c-check]").value, then: r.querySelector("[name=c-then]").value, else: r.querySelector("[name=c-else]").value }));
      change = f.editing ? { op: "update" + kind, id: f.editing, item } : { op: "add" + kind, item };
    }
    defineChange(change).then((r) => {
      if (r && r.ok) { const msg = r.entry ? r.entry.note + "." : "Saved."; resetDef(kind); if (kind !== "Look") f.det.open = false; say(msg); }
      else f.err.textContent = r ? r.error : (failed && failed.error) || "Not saved.";
    });
  }
  /* the look: the world's presentation cues, picked from the registry; the params each cue takes come from its spec */
  function renderLook(f) {
    const box = f.lookBox, caps = REG ? REG.capabilities.filter((c) => c.lifetime === "scene") : [];
    box.replaceChildren();
    const list = el("ul", { class: "lt-items lt-cues" }, ...(world.presentation || []).map((c, i) => {
      const cap = caps.find((x) => x.id === c.cue) || (REG && REG.capabilities.find((x) => x.id === c.cue));
      const known = !!cap;
      return el("li", { class: "lt-item" + (known ? "" : " lt-bad") },
        el("b", { text: c.cue + (c.params && Object.keys(c.params).length ? " · " + Object.values(c.params).join(", ") : "") }),
        el("small", { text: (/^always$/i.test(c.when) ? "Always" : "When " + c.when) + (known ? (cap.status === "available" ? "" : (cap.fallback ? ` · ${cap.provider} isn't here yet, so ${cap.fallback} stands in` : ` · ${cap.provider} isn't here yet, so it waits silently`)) : " · not in the registry, so it's never shown") }),
        el("span", { class: "lt-fb" }, el("button", { class: "lt-link lt-danger", type: "button", "aria-label": "Remove the cue " + c.cue, onclick: () => {
          const next = (world.presentation || []).filter((_, j) => j !== i);
          defineChange({ op: "setPresentation", cues: next }, "Removed the cue.");
        } }, "Remove")));
    }));
    const pick = el("select", { name: "cue", "aria-label": "Cue" }, ...caps.map((c) => el("option", { value: c.id, text: c.id + (c.status === "available" ? "" : ` (${c.provider}, planned)`) })));
    const params = el("div", { class: "lt-params lt-grid" });
    const draw = () => {
      params.replaceChildren();
      const cap = caps.find((x) => x.id === pick.value);
      for (const [k, s] of Object.entries((cap && cap.params) || {})) {
        let ctl;
        if (s.type === "enum") ctl = el("select", { name: "p-" + k }, ...s.options.map((o) => el("option", { value: o, text: o })));
        else ctl = el("input", { name: "p-" + k, inputmode: s.type === "number" ? "decimal" : null, maxlength: "80", placeholder: s.default != null ? String(s.default) : "" });
        if (s.default != null) ctl.value = String(s.default);
        params.append(el("label", null, k + (s.type === "number" && s.min != null ? ` (${s.min} to ${s.max})` : ""), ctl));
      }
      if (cap) params.append(el("p", { class: "lt-fine wide", text: cap.describe }));
    };
    pick.addEventListener("change", draw);
    box.append(list, el("div", { class: "lt-grid" }, el("label", null, "When", el("input", { name: "cwhen", maxlength: "200", placeholder: "always, or at Glass Reef, or Hull <= 4" })), el("label", null, "Cue", pick)), params);
    draw();
  }
  function lookChange(f) {
    const fd = new FormData(f.form), cue = fd.get("cue"), cap = REG && REG.capabilities.find((x) => x.id === cue);
    if (!cap) { f.err.textContent = "Pick a cue."; return null; }
    const params = {};
    for (const [k, s] of Object.entries(cap.params || {})) {
      const v = fd.get("p-" + k);
      if (v == null || v === "") continue;
      params[k] = s.type === "number" ? Number(v) : v;
    }
    const when = String(fd.get("cwhen") || "").trim() || "always";
    return { op: "setPresentation", cues: (world.presentation || []).concat([{ when, cue, params }]) };
  }
  function defineChange(change, msg) {
    if (busy) return Promise.resolve({ ok: false, error: "Still saving the last change." });
    const r = E.define(world, world.rev, change, { registry: REG || undefined });
    if (!r.ok) return Promise.resolve(r);
    return save(r.world, world.rev).then((ok) => {
      if (!ok) return { ok: false, error: failed ? failed.error : "Not saved." };
      if (msg) say(msg);
      render(); stage(null);
      return r;
    });
  }

  /* ---------- the map and the timeline ---------- */
  /* a deterministic spring layout of the places (same world, same map), normalized into the box */
  function layout(places) {
    const n = places.length, idx = new Map(places.map((p, i) => [p.id, i]));
    const pos = places.map((_, i) => ({ x: Math.cos((i / n) * 6.283) * 0.6 + (i % 3) * 0.01, y: Math.sin((i / n) * 6.283) * 0.6 }));
    const edges = [];
    for (const p of places) for (const l of p.links || []) if (idx.has(l)) edges.push([idx.get(p.id), idx.get(l)]);
    for (let it = 0; it < 240; it++) {
      const f = pos.map(() => ({ x: 0, y: 0 }));
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const dx = pos[i].x - pos[j].x, dy = pos[i].y - pos[j].y, d2 = Math.max(0.0004, dx * dx + dy * dy), k = 0.012 / d2;
        f[i].x += dx * k; f[i].y += dy * k; f[j].x -= dx * k; f[j].y -= dy * k;
      }
      for (const [a, b] of edges) {
        const dx = pos[b].x - pos[a].x, dy = pos[b].y - pos[a].y, d = Math.sqrt(dx * dx + dy * dy) || 0.01, k = (d - 0.45) * 0.08;
        f[a].x += (dx / d) * k; f[a].y += (dy / d) * k; f[b].x -= (dx / d) * k; f[b].y -= (dy / d) * k;
      }
      for (let i = 0; i < n; i++) { pos[i].x += f[i].x - pos[i].x * 0.004; pos[i].y += f[i].y - pos[i].y * 0.004; }
    }
    const xs = pos.map((p) => p.x), ys = pos.map((p) => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    return { pos: pos.map((p) => ({ x: x1 > x0 ? 12 + ((p.x - x0) / (x1 - x0)) * 76 : 50, y: y1 > y0 ? 14 + ((p.y - y0) / (y1 - y0)) * 72 : 50 })), edges };
  }
  function renderMap() {
    const box = $(".lt-map"), places = (world && world.places) || [];
    box.replaceChildren();
    $(".lt-map-none").hidden = !!places.length;
    box.hidden = !places.length;
    if (!places.length) return;
    const { pos, edges } = layout(places), here = (world.marks || {}).at, NS = "http://www.w3.org/2000/svg";
    const go = new Set(E.suggestActions(world, 60).filter((s) => s.kind === "travel").map((s) => s.label.replace(/^Go to /, "")));
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 100 100"); svg.setAttribute("preserveAspectRatio", "none"); svg.setAttribute("aria-hidden", "true");
    for (const [a, b] of edges) {
      const ln = document.createElementNS(NS, "line");
      for (const [k, v] of [["x1", pos[a].x], ["y1", pos[a].y], ["x2", pos[b].x], ["y2", pos[b].y]]) ln.setAttribute(k, String(v));
      if (places[a].id === here || places[b].id === here) ln.setAttribute("class", "lt-hot");
      svg.append(ln);
    }
    box.append(svg);
    places.forEach((p, i) => {
      const at = p.id === here, can = !at && go.has(p.name) && !(world.marks || {}).pending;
      const focus = ST && ST.focus && ST.focus.toLowerCase() === p.name.toLowerCase();
      box.append(el("button", { class: "lt-node" + (at ? " lt-here" : "") + (can ? " lt-open-path" : "") + (focus ? " lt-focus" : ""), type: "button", style: `left:${pos[i].x}%;top:${pos[i].y}%`, "data-place": p.name,
        "data-go": can ? `go to ${p.name}` : null, disabled: can ? null : true, "aria-label": at ? `${p.name}, the party is here` : can ? `Go to ${p.name}` : `${p.name}, no path from here` },
      el("i", { "aria-hidden": "true" }), el("span", { text: p.name }),
      ...(() => { const lie = (world.items || []).filter((x) => x.qty > 0 && x.holder === p.id); return lie.length ? [el("small", { class: "lt-lies", text: "✦ " + lie.map((x) => x.name).join(", ") })] : []; })()));
    });
  }
  function renderTimeline() {
    const revs = $(".lt-revs"), scrub = $(".lt-scrub");
    revs.replaceChildren(); scrub.replaceChildren();
    if (!world) return;
    const rows = E.timeline(world), reach = rows.filter((x) => x.reachable);
    if (reach.length > 1) {
      const r = el("input", { type: "range", min: String(reach[0].rev), max: String(world.rev), step: "1", value: String(pastRev || world.rev), "aria-label": "Look back to a revision" });
      r.addEventListener("input", () => inspectRev(Number(r.value) === world.rev ? null : Number(r.value)));
      scrub.append(el("label", { class: "lt-scrub-l" }, el("span", { text: `Revision ${reach[0].rev} to ${world.rev}` }), r));
    }
    for (const x of rows.slice().reverse()) {
      const what = x.kind === "turn" ? `Turn ${x.turn}` : x.kind === "undo" ? "Undo" : x.kind === "edit" ? "Hand edit" : "World";
      revs.append(el("li", null, el("button", { class: "lt-rev" + (x.rev === (pastRev || world.rev) ? " on" : "") + (x.undoneBy ? " lt-undone" : ""), type: "button", "data-rev": String(x.rev),
        disabled: x.reachable ? null : true, title: x.reachable ? null : "Before the world's definition last changed, so it can't be rebuilt", "aria-current": x.rev === (pastRev || world.rev) ? "true" : null },
      el("span", { class: "lt-rev-n", text: `${x.rev}` }), el("b", { text: what }), el("span", { class: "lt-rev-a", text: (x.narration || x.action || "").slice(0, 90) }),
      x.story.length ? el("span", { class: "lt-rev-k", text: x.story.map((k) => BEAT[k] || k).join(" · ") }) : null,
      x.source ? el("span", { class: "lt-rev-k lt-rev-src", text: "From " + x.source.title }) : null)));
    }
  }
  function inspectRev(rev) {
    if (!world) { pastRev = null; $(".lt-past").replaceChildren(); return; }
    pastRev = rev && rev !== world.rev ? rev : null;
    const box = $(".lt-past");
    box.replaceChildren();
    for (const b of pane.querySelectorAll(".lt-rev")) { const on = Number(b.dataset.rev) === (pastRev || world.rev); b.classList.toggle("on", on); if (on) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); }
    const sl = pane.querySelector(".lt-scrub input");
    if (sl) sl.value = String(pastRev || world.rev);
    root.classList.toggle("lt-looking-back", !!pastRev);
    if (!pastRev) { box.append(el("p", { class: "lt-fine", text: "Showing now. Pick an earlier revision to see the world as it stood, or to branch a new world from it." })); return; }
    const r = E.stateAt(world, pastRev);
    if (!r.ok) { box.append(el("p", { class: "lt-err", text: r.error })); return; }
    const st = r.state, diff = (a, b) => JSON.stringify(a) !== JSON.stringify(b);
    const row = (label, then, now) => el("li", { class: diff(then, now) ? "lt-diff" : null }, el("span", { text: label }), el("b", { text: then }), diff(then, now) ? el("small", { text: "now " + now }) : null);
    const list = el("ul", { class: "lt-then" });
    if ((world.places || []).length) list.append(row("Place", showVal("at", (st.marks || {}).at || ""), showVal("at", (world.marks || {}).at || "")));
    for (const f of st.fields) list.append(row(f.label, show(st.values[f.id]), world.values[f.id] === undefined ? "gone" : show(world.values[f.id])));
    for (const c of st.characters) if (c.stats) { const nowC = world.characters.find((x) => x.id === c.id); list.append(row(c.name, statLine(c, st), nowC ? statLine(nowC) : "gone")); }
    for (const rl of st.relations || []) { const nowR = (world.relations || []).find((x) => x.id === rl.id); list.append(row(`${charName(rl.a, st)} & ${charName(rl.b, st)} ${rl.label}`, String(rl.value), nowR ? String(nowR.value) : "gone")); }
    const qd = (m) => ((m && m.done) || []).length;
    if ((st.quests || []).length) list.append(row("Quests done", String(qd(st.marks)), String(qd(world.marks))));
    for (const sd of st.standings || []) { const nowS = (world.standings || []).find((x) => x.id === sd.id); list.append(row(standingLabel(sd, st), String(sd.value), nowS ? String(nowS.value) : "gone")); }
    const kn = (m) => ((m && m.known) || []).length;
    if ((st.knowledge || []).length) list.append(row("Things known", String(kn(st.marks)), String(kn(world.marks))));
    list.append(row("Facts", String(st.facts.length), String(world.facts.length)));
    box.append(el("p", { class: "lt-kicker", text: `Revision ${pastRev} · after turn ${st.turns}` }),
      el("p", { class: "lt-fine", text: r.entry.kind === "turn" ? (r.entry.narration || r.entry.action) : r.entry.note || r.entry.kind }), list,
      el("div", { class: "lt-acts" },
        el("button", { class: "btn quiet small", type: "button", "data-act": "now" }, "Back to now"),
        el("button", { class: "btn small", type: "button", "data-act": "branch" }, "Branch a new world from here")),
      el("p", { class: "lt-fine", text: "Looking back changes nothing. A branch is a separate world that starts here; this one stays exactly as it is." }));
  }
  function branchHere() {
    if (!world || !pastRev || busy) return;
    const r = E.branch(world, pastRev);
    if (!r.ok) { alertMsg(r.error); return; }
    closeSheet();
    addWorld(r.world, `${r.world.name} is a new world. ${world.name} is unchanged.`);
  }

  /* ---------- worlds on this device ---------- */
  function renderWorlds() {
    const l = store ? store.list() : { ok: false, worlds: [], error: "This browser won't save here." };
    for (const ul of pane.querySelectorAll(".lt-worlds")) {
      ul.replaceChildren(...l.worlds.map((w) => el("li", null, el("button", { class: "lt-wbtn" + (world && w.id === world.id ? " on" : ""), type: "button", "aria-current": world && w.id === world.id ? "true" : null,
        onclick: () => open(w.id) }, el("b", { text: w.name }), el("span", { text: `${w.turns} turn${w.turns === 1 ? "" : "s"} · revision ${w.rev}` + (w.origin ? " · a branch" : "") })))));
      if (!l.ok) ul.append(el("li", { class: "lt-err", text: l.error }));
      for (const d of l.damaged || []) ul.append(el("li", { class: "lt-err", text: `${d.name || "A world"} can't be opened: ${d.error}` }));
    }
  }

  /* ---------- quick changes ---------- */
  function renderChips() {
    const box = $(".lt-chips");
    box.replaceChildren();
    if (!world) return;
    const chips = [];
    const place = E.placeField(world);
    for (const f of world.fields) {
      const v = world.values[f.id];
      if (f.type === "int" || f.type === "number") { chips.push(`${f.label} -1`, `${f.label} +1`); }
      else if (f.type === "boolean") chips.push(`toggle ${f.label}`);
      else if (f.type === "enum") chips.push(`${f.label} = ${f.options[(f.options.indexOf(v) + 1) % f.options.length]}`);
      else if (place && f.id === place.id) chips.push("go to ");
      else chips.push(`${f.label} = `);
    }
    chips.splice(10);
    const ints = (world.charFields || []).filter((f) => f.type === "int");
    if (ints.length) chips.push(`check ${ints[0].label} vs 12 then `);
    chips.push("roll d20 vs 12 then ", "fact: ");
    for (const c of chips) box.append(el("button", { class: "lt-chip", type: "button", onclick: () => {
      const cur = input.value.trim();
      input.value = (cur ? cur.replace(/;?\s*$/, "; ") : "") + c;
      grow(); input.focus(); input.setSelectionRange(input.value.length, input.value.length);
    } }, c.trim().replace(/ then$/, " then …").replace(/^fact:$/, "fact: …").replace(/^go to$/, "go to …").replace(/=$/, "= …")));
  }

  /* ---------- a draft from a private prompt, transcript or lore entry (V4.2) ----------
     draft.js keeps one draft under prometheus.mythos.draft. The composer offers it; the turn that uses it names its
     source, and the chip on that turn leads back: to the entry on the Lore wall, or to the record in the archive file,
     whose fingerprint is checked again. The draft is removed only after the turn is saved, and only if it is still the
     same draft (another tab may have written a newer one). */
  const DR = window.MythosDraft || null;
  let draftOff = false, draftRaw = null;
  function readDraft() { try { return DR ? DR.read(window.localStorage) : { draft: null }; } catch (_) { return { draft: null, unreadable: true }; } }
  /* the draft this turn names: only while it is attached and the composer still holds words drafted from it */
  function draftFor(text) {
    if (!DR || draftOff) return null;
    const r = readDraft();
    if (!r.draft || !String(text || "").trim()) return null;
    return r;
  }
  function finishDraft(r) {
    const c = DR.clear(window.localStorage, r.raw);
    draftOff = false; draftRaw = null;
    if (!c.ok) alertMsg(c.error);
    renderDraft();
  }
  function renderDraft() {
    const box = $(".lt-draft");
    if (!box) return;
    const r = readDraft();
    box.replaceChildren();
    if (!world || creating || (!r.draft && !r.damaged)) { box.hidden = true; return; }
    box.hidden = false;
    if (r.damaged) {
      box.append(el("p", { class: "lt-fine", text: "A saved draft can't be read. It has been left exactly as it is." }),
        el("div", { class: "lt-acts" }, el("button", { class: "btn quiet small", type: "button", "data-act": "draft-discard", "data-force": "1" }, "Discard the damaged draft")));
      return;
    }
    const d = r.draft;
    if (draftRaw !== r.raw) { draftRaw = r.raw; draftOff = false; if (!input.value.trim()) { input.value = d.text; grow(); } }
    const where = d.origin === "lore" ? "your Lore wall" : `the private archive${d.file ? " " + d.file : ""}`;
    box.append(el("p", { class: "lt-tk" }, el("span", { text: "Draft" }), " ", el("b", { text: d.title })),
      el("p", { class: "lt-fine", text: `From ${where}.` + (d.full > d.text.length ? ` The composer holds the first ${d.text.length} of ${d.full} characters; edit it into a turn.` : " Edit it into a turn.")
        + (draftOff ? " This turn won't name it." : " The turn you confirm will name this source and lead back to it.") }),
      el("div", { class: "lt-acts" },
        input.value.trim() !== d.text ? el("button", { class: "btn quiet small", type: "button", "data-act": "draft-use" }, "Put the draft in the composer") : null,
        el("button", { class: "btn quiet small", type: "button", "data-act": "draft-source" }, "Open the source"),
        el("button", { class: "btn quiet small", type: "button", "data-act": draftOff ? "draft-attach" : "draft-detach" }, draftOff ? "Name the source" : "Don't name it"),
        el("button", { class: "btn quiet small", type: "button", "data-act": "draft-discard" }, "Discard draft")));
  }
  function useDraft() {
    const r = readDraft();
    if (!r.draft) { renderDraft(); return; }
    if (input.value.trim() && input.value.trim() !== r.draft.text && !window.confirm("Replace what's in the composer with the draft?")) return;
    input.value = r.draft.text; grow(); draftOff = false; renderDraft(); input.focus();
  }
  function discardDraft(force) {
    const r = readDraft();
    const c = DR ? DR.clear(window.localStorage, r.raw, force) : { ok: true };
    if (!c.ok) { alertMsg(c.error); renderDraft(); return; }
    if (r.draft && input.value.trim() === r.draft.text) { input.value = ""; grow(); }
    draftOff = false; draftRaw = null; renderDraft(); say("Draft discarded. The source itself is unchanged.");
  }
  function sourceChip(e) {
    const s = e.source;
    return el("p", { class: "lt-src" }, el("button", { class: "lt-pill lt-src-btn", type: "button", "data-act": "source", "data-rev": String(e.rev),
      "aria-label": `Open the source of turn ${e.turn}: ${s.title}` }, el("span", { text: s.origin === "lore" ? "From the Lore wall" : "From a private archive" }), " ", el("b", { text: s.title })));
  }
  /* The path back: the Lore wall shows the entry; an archive source asks for its file again and checks the fingerprint. */
  function openSource(s) {
    if (s.origin === "lore") {
      const shown = typeof window.MYTHOS_SHOW_ENTRY === "function" && window.MYTHOS_SHOW_ENTRY(s.id);
      if (!shown) say(`“${s.title}” is no longer on the Lore wall. The turn keeps the words it was given.`);
      return;
    }
    if (window.MythosArchive && window.MythosArchive.reopen) window.MythosArchive.reopen(s);
    else say("The archive reader isn't loaded on this page.");
  }
  window.addEventListener("mythos:draft", () => { draftRaw = null; if (world) renderDraft(); });
  window.addEventListener("storage", (e) => { if (DR && e.key === DR.KEY && world) { draftRaw = null; renderDraft(); } });

  /* ---------- preview, confirm, undo ---------- */
  function renderProposal() {
    prop.replaceChildren();
    prop.hidden = !proposal;
    root.classList.toggle("lt-previewing", !!proposal);
    if (!proposal) return;
    const p = proposal;
    if (!p.ok) {
      prop.append(...[el("p", { class: "lt-tk", text: tale ? `${tellerName(tale.source)} suggested something this world can't do` : "That turn can't happen yet" }),
        el("ul", { class: "lt-errs" }, ...p.errors.map((x) => el("li", { text: x }))),
        tale && tale.action ? el("p", { class: "lt-fine" }, "It said: ", el("code", { text: tale.action })) : null,
        el("div", { class: "lt-acts" }, el("button", { class: "btn quiet small", type: "button", "data-act": "cancel" }, "Change it"))].filter(Boolean));   // native append would print "null"
      return;
    }
    const none = !p.changes.length && !p.rolls.length && !p.factsAdded.length && !(p.story || []).length;
    const reacts = (p.story || []).some((b) => ["rule", "quest", "event", "meanwhile", "learned", "standing", "kept", "broken"].includes(b.kind));
    const ripples = (p.story || []).some((b) => b.kind === "learned" || b.kind === "standing");
    const vowed = (p.story || []).some((b) => b.kind === "kept" || b.kind === "broken");
    prop.append(...[el("p", { class: "lt-tk", text: `If this happens · turn ${world.turns + 1}` }, tale ? el("em", { class: "lt-by", text: tellerName(tale.source) }) : null),
      ...turnBody(p, true),
      tale ? taleView(tale) : null,
      none ? el("p", { class: "lt-fine", text: "Story only. No field changes." }) : null,
      reacts ? el("p", { class: "lt-fine", text: vowed ? "Includes how the world answers: a promise kept or broken, named with its cause, and only what this world says follows. Nothing is saved until you confirm."
        : ripples ? "Includes how the world answers: what the party learns and how others come to regard it, named with their cause. Nothing is saved until you confirm."
        : "Includes how the world answers: its rules, quests, events and what others pursue meanwhile. Nothing is saved until you confirm." }) : null,
      el("div", { class: "lt-acts" },
        el("button", { class: "btn quiet small", type: "button", "data-act": "cancel" }, "Cancel"),
        el("button", { class: "btn lt-confirm", type: "button", "data-act": "confirm" }, "Confirm turn"))].filter(Boolean));   // native append would print "null"
    prop.classList.toggle("lt-dealt", !still());
  }
  function preview() {
    if (!world) return;
    const text = input.value.trim();
    if (!text) { input.focus(); return; }
    halt();
    tale = null;
    proposal = E.step(world, text);
    renderProposal();
    const b = prop.querySelector(".lt-confirm") || prop.querySelector("button");
    if (b) b.focus({ preventScroll: true });
    prop.scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" });
  }
  function previewAction(text) {
    if (!world || busy) return;
    input.value = text; grow(); closeSheet(); preview();
  }
  /* Every write goes through one path: the Web Lock and revision ledger in store.saveSerial, one write at a time. */
  function serial(task) {
    if (busy) return Promise.resolve({ ok: false, code: "busy", error: "Still saving the last change." });
    busy = true; root.setAttribute("aria-busy", "true");
    return Promise.resolve().then(task).catch(() => ({ ok: false, code: "uncertain", error: "Something went wrong while saving. Reload before playing on." }))
      .finally(() => { busy = false; root.removeAttribute("aria-busy"); });
  }
  function apply(p, opts) {
    if (busy) return Promise.resolve(null);
    const r = E.commit(world, world.rev, p, opts || {});
    if (!r.ok) {
      if (r.code === "stale" || r.code === "duplicate") reloadWorld("This world changed somewhere else. It has been reloaded; preview the turn again.");
      failed = { error: r.error }; alertMsg(r.error); return Promise.resolve(null);
    }
    return save(r.world, world.rev).then((ok) => (ok ? r : null));
  }
  function save(next, expectedRev) {
    const base = world;
    return serial(() => (store ? store.saveSerial(next, expectedRev) : { ok: false, error: "This browser won't save here." })).then((s) => {
      if (s.code === "busy") return false;
      if (world !== base) return false; /* the world was switched or reloaded while this was saving */
      if (!s.ok) {
        if (s.code === "stale" || s.code === "lineage") {
          reloadWorld();
          failed = null;
          alertMsg(world ? `This world was saved in another tab, so that change wasn't added. It now shows revision ${world.rev}; preview it again.` : s.error);
          return false;
        }
        failed = { error: s.error, code: s.code };
        alertMsg(s.error, s.code === "write" || s.code === "full");
        renderSave();
        return false;
      }
      world = next; failed = null; alertMsg(null); pastRev = null; recapOn = false;
      return true;
    });
  }
  function confirmTurn() {
    if (!proposal || !proposal.ok || busy) return;
    const n = world.turns + 1;
    const src = draftFor(input.value);
    feel();
    apply(proposal, src ? { source: DR.source(src.draft) } : null).then((r) => {
      if (!r) { felt = null; return; }
      if (src) finishDraft(src);
      const told = tale;
      proposal = null; tale = null; input.value = ""; grow();
      render();
      const last = chron.lastElementChild;
      if (last) { last.classList.add("lt-fresh"); last.scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" }); }
      stage(r.entry, last, told ? told.cues : null);
      const waits = world.marks && world.marks.pending ? eventOf(world.marks.pending) : null;
      say(`Turn ${n} saved.` + (src ? ` It names its source, ${src.draft.title}.` : "") + (waits ? ` ${waits.title}: choose an answer.` : ""));
      const first = waits && evBox.querySelector(".lt-choice");
      if (first) { first.focus({ preventScroll: true }); evBox.scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" }); }
      else input.focus({ preventScroll: true });
    });
  }
  function doUndo() {
    if (!world || busy) return;
    const t = E.undoTarget(world);
    if (t.error) { say(t.error); return; }
    const r = E.undo(world, world.rev);
    if (!r.ok) { alertMsg(r.error); return; }
    feel();
    save(r.world, world.rev).then((ok) => {
      if (!ok) { felt = null; return; }
      proposal = null;
      render(); stage(r.entry, chron.lastElementChild);
      say(t.entry.kind === "turn" ? `Undid turn ${t.entry.turn}. Saved as revision ${world.rev}.` : `Undid the hand edit. Saved as revision ${world.rev}.`);
    });
  }

  /* ---------- the storyteller ----------
     A storyteller only ever proposes. Its answer is read by the engine (fromSuggestion), previewed like any other
     turn with its reasons and anything set aside, and saved only when the player confirms. */
  const tellWork = $(".lt-tellwork");
  function tellerName(id) { return id === "device" ? "The model on this device" : id === "paste" ? "Your AI" : "The storyteller"; }
  function taleView(t) {
    const bits = [];
    if (t.why && t.why.length) bits.push(el("details", { class: "lt-why" }, el("summary", { text: "Why this" }), el("ul", null, ...t.why.map((w) => el("li", { text: w })))));
    const aside = [...(t.notes || []), ...(t.dropped || []).map((d) => `"${String(d.id).slice(0, 40)}" was left out: ${d.why}.`)];
    if (aside.length) bits.push(el("ul", { class: "lt-aside", "aria-label": "Set aside" }, ...aside.map((n) => el("li", { text: n }))));
    if (t.cues && t.cues.length) bits.push(el("p", { class: "lt-fine", text: "With this turn: " + t.cues.map((c) => c.id).join(", ") + ". Look only, never saved." }));
    return bits.length ? el("div", { class: "lt-tale" }, ...bits) : null;
  }
  function renderTeller() {
    const box = $(".lt-teller"), tbtn = $(".lt-tell");
    const on = !!(TL && world && REG);
    box.hidden = !on; tbtn.hidden = !on;
    if (!on) return;
    const bar = $(".lt-tellbar");
    bar.replaceChildren(el("span", { class: "lt-tellname", text: "Storyteller" }),
      ...TL.PROVIDERS.filter((p) => p.id !== "device" || devStatus === "available").map((p) =>
        el("button", { class: "lt-pill lt-tpick", type: "button", "data-act": "teller", "data-teller": p.id, "aria-pressed": teller === p.id ? "true" : "false", title: p.detail },
          p.id === "loom" ? "Offline" : p.id === "device" ? "On this device" : "Another AI")));
    tbtn.disabled = !!(world.marks && world.marks.pending) || !!telling;
    tbtn.title = world.marks && world.marks.pending ? "Answer the event first." : "Write what you want to happen, or leave it blank, and the storyteller proposes the turn.";
    if (teller !== "paste" && !telling) { tellWork.hidden = true; tellWork.replaceChildren(); }
  }
  function pickTeller(id) {
    if (!TL || !TL.PROVIDERS.some((p) => p.id === id)) return;
    halt(); teller = id; renderTeller();
    if (id === "paste") showPaste();
    say(`${tellerName(id)} will tell the next turn.`);
  }
  function showTale(r, base) {
    if (world !== base || world.rev !== base.rev) { say("The world moved on while the storyteller was answering, so that answer was set aside."); return; }
    proposal = r.proposal || { ok: false, errors: r.errors || ["The storyteller's answer couldn't be used."], changes: [], rolls: [], factsAdded: [] };
    if (!r.proposal) proposal.ok = false;
    tale = { source: r.source, why: r.why || [], notes: r.notes || [], cues: r.cues || [], dropped: r.dropped || [], action: r.action || "" };
    renderProposal();
    const b = prop.querySelector(".lt-confirm") || prop.querySelector("button");
    if (b) b.focus({ preventScroll: true });
    prop.scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" });
    say(proposal.ok ? `${tellerName(r.source)} proposes turn ${world.turns + 1}. Confirm it or cancel.` : `${tellerName(r.source)}'s suggestion can't happen yet.`);
  }
  function failTale(source, error, notes) {
    proposal = { ok: false, errors: [error], changes: [], rolls: [], factsAdded: [] };
    tale = { source, why: [], notes: notes || [], cues: [], dropped: [] };
    renderProposal();
  }
  function tell() {
    if (!TL || !world || busy || telling) return;
    if (world.marks && world.marks.pending) { say("Answer the event first."); return; }
    const intent = input.value.trim(), base = world;
    closeSheet();
    if (teller === "paste") { showPaste(); return; }
    if (teller === "device") {
      const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 90000);
      telling = { ctl, base };
      tellWork.hidden = false;
      tellWork.replaceChildren(el("p", { class: "lt-asking", role: "status" }, "Asking the model on this device. It can take a while. ", el("button", { class: "btn quiet small", type: "button", "data-act": "stop" }, "Stop")));
      renderTeller();
      TL.device(world, REG, intent, { signal: ctl.signal, providers: ST ? ST.providers() : [] }).then((a) => {
        clearTimeout(timer);
        if (!telling || telling.ctl !== ctl) return;   // stopped, or replaced by something newer
        telling = null; tellWork.hidden = true; tellWork.replaceChildren(); renderTeller();
        if (world !== base) return;
        if (!a.ok) { failTale("device", a.error === "Stopped." ? "The model took too long, so it was stopped. Nothing was changed." : a.error, a.notes); return; }
        const r = TL.tell(world, REG, a.suggestion, { providers: ST ? ST.providers() : [] });
        showTale({ ...r, notes: a.notes }, base);
      });
      return;
    }
    const s = TL.loom(world, intent);
    if (s.error) { failTale("loom", s.error); return; }
    showTale(TL.tell(world, REG, s, { providers: ST ? ST.providers() : [] }), base);
  }
  function halt(msg) {
    if (!telling) return;
    try { telling.ctl.abort(); } catch (_) { /* already stopped */ }
    telling = null; tellWork.hidden = true; tellWork.replaceChildren(); renderTeller();
    if (msg) say(msg);
  }
  function showPaste() {
    if (!world) return;
    tellWork.hidden = false;
    tellWork.replaceChildren(
      el("p", { class: "lt-fine", text: "Copy the brief into any AI you choose, then paste its answer here. Nothing is sent from this page, and nothing is saved until you confirm the turn." }),
      el("div", { class: "lt-acts" }, el("button", { class: "btn quiet small", type: "button", "data-act": "copybrief" }, "Copy the brief")),
      el("label", { class: "lt-sr", for: "lt-answer", text: "The AI's answer" }),
      el("textarea", { id: "lt-answer", class: "lt-input lt-answer", rows: "3", maxlength: String(TL.MAX_ANSWER), placeholder: "Paste the AI's answer", autocomplete: "off" }),
      el("div", { class: "lt-acts" }, el("button", { class: "btn small", type: "button", "data-act": "readanswer" }, "Read the answer")));
  }
  function copyBrief(btn) {
    if (!world || !TL) return;
    const text = TL.prompt(world, REG, input.value.trim(), { providers: ST ? ST.providers() : [] });
    const done = (ok) => { btn.textContent = ok ? "Copied" : "Couldn't copy"; say(ok ? "The brief is copied. Paste it into your AI." : "The browser didn't allow copying. Select the brief below and copy it."); if (!ok) showBrief(text); setTimeout(() => { btn.textContent = "Copy the brief"; }, 2500); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => done(true), () => done(false));
    else done(false);
  }
  function showBrief(text) {
    if (tellWork.querySelector(".lt-brief")) return;
    tellWork.insertBefore(el("textarea", { class: "lt-input lt-brief", rows: "4", readonly: "readonly", "aria-label": "The brief" }, text), tellWork.children[2] || null);
  }
  function readAnswer() {
    if (!world || !TL) return;
    const box = $("#lt-answer"), base = world;
    const a = TL.parse(box ? box.value : "");
    if (!a.ok) { failTale("paste", a.error, a.notes); return; }
    showTale({ ...TL.tell(world, REG, { ...a.suggestion, source: "paste" }, { providers: ST ? ST.providers() : [] }), notes: a.notes }, base);
  }
  if (TL) TL.deviceStatus().then((s) => { devStatus = s; if (world) renderTeller(); });

  /* ---------- presentation: only cues present() picks from the registry ---------- */
  let stagedId = "";
  function stage(entry, node, extra) {
    if (ST && (world ? world.id : "") !== stagedId) { stagedId = world ? world.id : ""; ST.reset(); }
    if (!world || !REG) { cues = { cues: [], dropped: [] }; if (ST) ST.play([], {}); return; }
    cues = E.present(world, entry || null, REG, { providers: ST ? ST.providers() : [] });
    /* a storyteller's cues are presentation only: they play once with the turn they came with and are never saved */
    for (const c of extra || []) if (!cues.cues.some((x) => x.id === c.id)) cues.cues.push({ ...c, source: "storyteller" });
    root.dataset.cues = cues.cues.map((c) => c.id).join(" ");
    if (ST) ST.play(cues.cues, { fresh: !!entry, node });
  }

  /* ---------- header, save state, alerts, live announcements ---------- */
  const live = el("p", { class: "lt-sr", "aria-live": "polite" });
  pane.append(live);
  function say(t) { live.textContent = ""; requestAnimationFrame(() => { live.textContent = t; }); }
  function alertMsg(t, retry) {
    alertBox.replaceChildren();
    alertBox.hidden = !t;
    if (!t) return;
    alertBox.append(el("span", { text: t }));
    if (retry && proposal && proposal.ok) alertBox.append(el("button", { class: "btn quiet small", type: "button", "data-act": "confirm" }, "Try again"));
  }
  function renderSave() {
    const s = $(".lt-save");
    if (!world) { s.textContent = ""; return; }
    s.className = "lt-save" + (failed ? " lt-bad" : "");
    s.textContent = failed ? `Not saved. Showing the last save, revision ${world.rev}.` : `Saved on this device · revision ${world.rev}`;
    s.dataset.rev = String(world.rev);
  }
  function renderHead() {
    $(".lt-kicker").textContent = world ? `Living Table · ${world.turns} turn${world.turns === 1 ? "" : "s"}` : "Living Table";
    $(".lt-title").textContent = world ? world.name : "";
    $(".lt-premise").textContent = world ? world.premise : "";
    const o = $(".lt-origin");
    o.hidden = !(world && world.origin);
    o.textContent = world && world.origin ? `A branch of ${world.origin.name}, from turn ${world.origin.turn}.` : "";
    const t = world ? E.undoTarget(world) : { error: "Nothing to undo yet." };
    const u = $(".lt-undo");
    u.disabled = !!t.error;
    u.textContent = t.error ? "Undo" : t.entry.kind === "turn" ? `Undo turn ${t.entry.turn}` : "Undo edit";
    u.title = t.error || "";
    const snd = $(".lt-sound");
    snd.hidden = !ST || !REG;
    snd.textContent = ST && ST.soundOn ? "Sound on" : "Sound off";
    snd.setAttribute("aria-pressed", ST && ST.soundOn ? "true" : "false");
    renderSave();
  }

  function render() {
    const mode = creating || !world ? "create" : "play";
    root.dataset.mode = mode;
    root.classList.toggle("lt-r2w", r2(world));
    $(".lt-create").hidden = mode !== "create";
    for (const s of [".lt-head", ".lt-chron", ".lt-compose"]) $(s).hidden = mode !== "play";
    renderRecap(mode);
    if (mode === "create") renderCreate();
    renderHead(); renderScene(); renderHud(mode); renderChronicle(); renderInspector(); renderWorlds(); renderEvent(); renderChips(); renderTeller(); renderProposal();
    renderMap(); renderTimeline(); inspectRev(pastRev); renderDraft();
    felt = null;   // felt once, by this render
    root.classList.toggle("lt-has-world", !!world);
    fitDock();
  }
  /* the count at a glance, held in the composer so a turn's cost is seen where the turn is written */
  function renderHud(mode) {
    const box = $(".lt-hudwrap");
    const b = mode === "play" && world ? boardView(true) : null;
    box.replaceChildren(...(b ? [b] : []));
    box.hidden = !b;
  }
  /* The composer rides above the dock, but never so tall that it covers the story's header (its Sound, Map and World
     buttons) when the page is at the top, or the middle of the screen. Where the screen is too short for that, the
     composer sits in the page instead. */
  function fitDock() {
    const head = $(".lt-head"), comp = $(".lt-compose");
    if (!head || !comp) return;
    const below = parseFloat(getComputedStyle(comp).bottom) || 0;
    const top = head.hidden ? 0 : head.getBoundingClientRect().bottom + window.scrollY;
    // the room under the header, and never past the middle of the screen, so whatever a player scrolls to the middle
    // stays in reach above the composer
    const room = Math.floor(Math.min(window.innerHeight - below - top - 8, window.innerHeight / 2 - below - 24));
    root.classList.toggle("lt-dock-static", room < 200);
    root.style.setProperty("--lt-room", `${Math.max(room, 200)}px`);
  }
  let fitQueued = false;
  const fitSoon = () => { if (fitQueued) return; fitQueued = true; requestAnimationFrame(() => { fitQueued = false; fitDock(); }); };
  window.addEventListener("resize", fitSoon);
  if (typeof ResizeObserver === "function") new ResizeObserver(fitSoon).observe($(".lt-head"));

  /* ---------- opening, reloading, other tabs ---------- */
  function open(id) {
    const r = store.load(id);
    if (!r.ok) { alertMsg(r.error); return; }
    halt(); tale = null;
    world = r.world; proposal = null; failed = null; creating = false; pastRev = null; alertMsg(null); recapOn = true; chronAll = false;
    store.setActive(world.id);
    closeSheet(); render(); stage(null);
  }
  function reloadWorld(note) {
    if (!world || !store) return;
    const r = store.load(world.id);
    if (r.ok) { world = r.world; } else { world = null; }
    halt(); proposal = null; tale = null; pastRev = null;
    render(); stage(null);
    if (note) alertMsg(note);
  }
  window.addEventListener("storage", (e) => {
    if (e.key !== E.KEY || !world) return;
    const r = store.load(world.id);
    if (!r.ok || r.world.rev !== world.rev) reloadWorld(proposal ? "This world changed in another tab. It has been reloaded; preview your turn again." : "This world changed in another tab and has been reloaded.");
    else renderWorlds();
  });

  /* Mythos's own Import (footer) writes prometheus.mythos.* in this tab and says so with pk:store. */
  window.addEventListener("pk:store", (e) => {
    const d = e.detail || {};
    if (d.pillar !== "mythos" || d.k !== "worlds") return;
    if (world) reloadWorld(proposal ? "The worlds were replaced by an import. Preview your turn again." : null);
    else { const l = store && store.list(); if (l && l.ok && l.worlds.length) open(l.worlds[l.worlds.length - 1].id); else renderWorlds(); }
  });

  /* ---------- the world sheet and the map sheet on a phone (and the map drawer below ultrawide) ---------- */
  const inspect = $(".lt-inspect"), atlasEl = $(".lt-atlas"), scrim = $(".lt-scrim"), worldBtn = $(".lt-world-btn"), atlasBtn = $(".lt-atlas-btn");
  const wideAtlas = () => window.matchMedia("(min-width: 2600px)").matches;
  function openSheet() {
    closeAtlas(true);
    sheet = true; root.classList.add("lt-sheet"); document.body.classList.add("lt-sheet-open"); scrim.hidden = false;
    inspect.setAttribute("role", "dialog"); inspect.setAttribute("aria-modal", "true"); inspect.setAttribute("aria-label", "The world");
    worldBtn.setAttribute("aria-expanded", "true");
    inspect.focus();
  }
  function openAtlas() {
    if (wideAtlas()) { atlasEl.focus(); return; }
    if (sheet) closeSheet(true);
    atlas = true; root.classList.add("lt-atlas-open"); document.body.classList.add("lt-sheet-open"); scrim.hidden = false;
    atlasEl.setAttribute("role", "dialog"); atlasEl.setAttribute("aria-modal", "true");
    atlasBtn.setAttribute("aria-expanded", "true");
    atlasEl.focus();
  }
  function closeAtlas(quiet) {
    if (!atlas) return;
    atlas = false; root.classList.remove("lt-atlas-open"); if (!sheet) { document.body.classList.remove("lt-sheet-open"); scrim.hidden = true; }
    atlasEl.removeAttribute("role"); atlasEl.removeAttribute("aria-modal");
    atlasBtn.setAttribute("aria-expanded", "false");
    if (!quiet) atlasBtn.focus({ preventScroll: true });
  }
  function closeSheet(quiet) {
    closeAtlas(quiet);
    if (!sheet) return;
    sheet = false; root.classList.remove("lt-sheet"); document.body.classList.remove("lt-sheet-open"); scrim.hidden = true;
    inspect.removeAttribute("role"); inspect.removeAttribute("aria-modal");
    worldBtn.setAttribute("aria-expanded", "false");
    if (!quiet) worldBtn.focus({ preventScroll: true });
  }

  /* ---------- events ---------- */
  function grow() { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 160) + "px"; }
  input.addEventListener("input", grow);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); preview(); } });
  $(".lt-form").addEventListener("submit", (e) => { e.preventDefault(); preview(); });
  pane.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (sheet || atlas) { e.preventDefault(); closeSheet(); }
    else if (telling) { e.preventDefault(); halt("Stopped. Nothing was changed."); }
    else if (proposal) { e.preventDefault(); proposal = null; tale = null; renderProposal(); input.focus(); }
  });
  pane.addEventListener("click", (e) => {
    const g = e.target.closest("[data-go]");
    if (g && pane.contains(g) && !g.disabled) { previewAction(g.dataset.go); return; }
    const tl = e.target.closest("[data-tell]");
    if (tl && pane.contains(tl) && !tl.disabled) { if (!world || busy || telling) return; input.value = tl.dataset.tell; grow(); tell(); return; }
    const ch = e.target.closest("[data-choice]");
    if (ch && pane.contains(ch)) { previewAction(chooseAction(Number(ch.dataset.choice))); return; }
    const rv = e.target.closest("[data-rev].lt-rev");
    if (rv && pane.contains(rv) && !rv.disabled) { inspectRev(Number(rv.dataset.rev)); return; }
    const b = e.target.closest("[data-act]");
    if (!b || !pane.contains(b)) return;
    const act = b.dataset.act;
    if (act === "confirm") confirmTurn();
    else if (act === "cancel") { halt(); proposal = null; tale = null; renderProposal(); input.focus(); }
    else if (act === "tell") tell();
    else if (act === "teller") pickTeller(b.dataset.teller);
    else if (act === "stop") { halt("Stopped. Nothing was changed."); }
    else if (act === "copybrief") copyBrief(b);
    else if (act === "readanswer") readAnswer();
    else if (act === "undo") doUndo();
    else if (act === "recap") { recapOn = false; renderRecap("play"); input.focus(); }
    else if (act === "fold") { chronAll = !chronAll; renderChronicle(); const f = $(".lt-fold-btn"); if (f) f.focus({ preventScroll: true }); }
    else if (act === "sheet") openSheet();
    else if (act === "atlas") openAtlas();
    else if (act === "close") closeSheet();
    else if (act === "now") inspectRev(null);
    else if (act === "branch") branchHere();
    else if (act === "draft-use") useDraft();
    else if (act === "draft-detach") { draftOff = true; renderDraft(); say("The draft stays saved. This turn won't name it."); }
    else if (act === "draft-attach") { draftOff = false; renderDraft(); }
    else if (act === "draft-discard") discardDraft(b.dataset.force === "1");
    else if (act === "draft-source") { const d = DR && DR.read(localStorage).draft; if (d) openSource(DR.source(d)); }
    else if (act === "source") { const e2 = world && world.log.find((x) => x.rev === Number(b.dataset.rev)); if (e2 && e2.source) openSource(e2.source); }
    else if (act === "sound" && ST) { ST.toggleSound(); renderHead(); say(ST.soundOn ? "Sound is on for this visit." : "Sound is off."); }
    else if (act === "example") {
      let w;
      try { w = exampleWorld(); } catch (err) { alertMsg("The example world couldn't be built: " + err.message); return; }
      addWorld(w, `${w.name} is ready. The crew is at Gull Dock.`);
    }
    else if (act === "new") { creating = true; proposal = null; closeSheet(); render(); const n = $(".lt-create input"); if (n) n.focus(); }
    else if (act === "export" && world) {
      const a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(E.exportWorld(world), null, 1)], { type: "application/json" })), download: `mythos-world-${world.name.replace(/[^\w-]+/g, "-").slice(0, 40)}-rev${world.rev}.json` });
      document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    } else if (act === "import") {
      const f = el("input", { type: "file", accept: "application/json" });
      f.onchange = () => {
        const file = f.files[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) { alertMsg("That file is over 2 MB, so it wasn't opened."); return; }
        file.text().then((t) => {
          const r = E.importWorld(t);
          if (!r.ok) { alertMsg(r.error); return; }
          serial(() => store.saveSerial(r.world, 0)).then((s) => {
            if (!s.ok) { alertMsg(s.error); return; }
            open(r.world.id); say(`Imported ${r.world.name} as a new world.`);
          });
        });
      };
      f.click();
    } else if (act === "delete" && world) {
      if (!window.confirm(`Delete ${world.name} and its ${world.turns} turns from this device? Export it first if you want a copy.`)) return;
      const gone = world;
      serial(() => store.removeSerial(gone.id, gone.rev, E.digest(gone))).then((r) => {
        if (!r.ok) { alertMsg(r.error); return; }
        if (world !== gone) return;
        const next = store.list().worlds[0];
        world = null; closeSheet();
        if (next) open(next.id); else { render(); stage(null); }
      });
    }
  });
  $(".lt-addchar").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target, name = f.elements.name.value.trim();
    defineChange({ op: "addCharacter", name: f.elements.name.value, facts: f.elements.facts.value }).then((r) => {
      f.querySelector(".lt-err").textContent = r && r.ok ? "" : (r ? r.error : failed && failed.error) || "";
      if (r && r.ok) { say(`Added ${name}.`); f.reset(); }
    });
  });
  $(".lt-rename").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    defineChange({ op: "rename", name: f.elements.name.value, premise: f.elements.premise.value }, "Saved the name.").then((r) => {
      f.querySelector(".lt-err").textContent = r && r.ok ? "" : (r ? r.error : failed && failed.error) || "";
    });
  });
  window.matchMedia("(max-width: 899px)").addEventListener("change", () => { if (!narrow()) closeSheet(true); });
  window.matchMedia("(min-width: 2600px)").addEventListener("change", () => { if (wideAtlas()) closeAtlas(true); });

  /* ---------- start: the active world, else the newest, else the blank-world form ---------- */
  (function start() {
    if (!store) { creating = true; render(); alertMsg("This browser won't keep worlds (storage is blocked)."); return; }
    const l = store.list();
    if (!l.ok) { creating = true; render(); alertMsg(l.error); return; }
    const id = store.active(), pick = l.worlds.find((w) => w.id === id) || l.worlds[l.worlds.length - 1];
    if (pick) { world = pick; render(); stage(null); } else { creating = true; render(); }
  })();
  window.MYTHOS_TABLE = { get world() { return world; }, get proposal() { return proposal; }, get cues() { return cues; }, render };
})();
