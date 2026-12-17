/* Mythos genesis (Duet R4, onboarding on top of V4.1 31-MYTHOS-01/02/08).

   The first journey begins with nothing. One card at a time, the owner says what is real: the world's name, what is true
   before the first turn, what it keeps count of, where it begins, who is there, what they're tested on, and one law the
   world obeys. Each answer is plain words, read here into the engine's own definitions, and shown back before anything
   exists. Nothing is prefilled and nothing is assumed: the sparks offered on each card are invented examples, and a spark
   only fills the box; the owner keeps or changes it.

   build(answers) turns the answers into a world through exactly the engine calls an author makes by hand (createWorld,
   then define for stats, places and the law, then the first place), so the result is an ordinary world with an ordinary,
   verifiable history. Pure and synchronous; nothing is saved here. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./table-engine.js"));
  else root.MYTHOS_GENESIS = factory(root.MYTHOS_WORLD);
})(typeof self !== "undefined" ? self : this, function (E) {
  "use strict";
  const trim = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
  const lines = (s) => String(s == null ? "" : s).split(/\n|;/).map(trim).filter(Boolean);
  const NUM = "(-?\\d+)";

  /** readField("Oxygen 0 to 10, starts at 8") -> { ok, field:{ label, type, min, max, default, options }, says } | { ok:false, error }.
      Forms: "Label 0 to 10 [starts N]", "Label 0-10", "Label N" (a count starting at N), "Label" (a count from 0),
      "Label yes/no" or "Label?" (true or false), "Label: a, b, c" or "Label one of a, b, c" (a choice), "Label = words" (text). */
  function readField(line) {
    let t = trim(line).replace(/[.]$/, "");
    if (!t) return { ok: false, error: "Write something to keep track of." };
    let m;
    const done = (field, says) => {
      if (!field.label) return { ok: false, error: `"${t}" needs a name before its numbers or options.` };
      if (field.label.length > E.LIMITS.label) return { ok: false, error: `"${field.label.slice(0, 30)}…" is longer than ${E.LIMITS.label} characters.` };
      const r = E.makeField(field);
      return r.errors ? { ok: false, error: r.errors[0] } : { ok: true, field, says };
    };
    if ((m = /^(.+?)\s*(?:\(\s*yes\s*(?:\/|or)\s*no\s*\)|yes\s*(?:\/|or)\s*no|true\s*(?:\/|or)\s*false|\?)$/i.exec(t)))
      return done({ label: trim(m[1]), type: "boolean", default: false }, "yes or no, starts no");
    if ((m = /^(.+?)\s*(?::|\bone of\b)\s*(.+,.+)$/i.exec(t))) {
      const options = m[2].split(/,|\bor\b/).map(trim).filter(Boolean);
      return done({ label: trim(m[1]), type: "enum", options, default: options[0] }, `one of ${options.join(", ")}, starts ${options[0]}`);
    }
    if ((m = /^(.+?)\s*=\s*(.+)$/.exec(t))) return done({ label: trim(m[1]), type: "string", default: trim(m[2]) }, `words, starts "${trim(m[2])}"`);
    if ((m = new RegExp(`^(.+?)\\s+(?:from\\s+)?${NUM}\\s*(?:to|-|–|…|\\.\\.)\\s*${NUM}(?:\\s*,?\\s*(?:starts?|starting|begins?)\\s*(?:at|on)?\\s*${NUM})?$`, "i").exec(t))) {
      const min = Number(m[2]), max = Number(m[3]), d = m[4] !== undefined ? Number(m[4]) : max;
      if (min >= max) return { ok: false, error: `In "${t}" the first number has to be smaller than the second.` };
      return done({ label: trim(m[1]), type: "int", min, max, default: d }, `a number from ${min} to ${max}, starts ${d}`);
    }
    if ((m = new RegExp(`^(.+?)\\s*,?\\s*(?:starts?\\s*(?:at|on)?\\s*)?${NUM}$`, "i").exec(t)))
      return done({ label: trim(m[1]), type: "int", min: 0, default: Number(m[2]) }, `a count from 0, starts ${m[2]}`);
    return done({ label: t, type: "int", min: 0, default: 0 }, "a count from 0, starts 0");
  }

  /** readPerson("Ione: the last ferryman") -> { name, facts } ("Name - fact", "Name, fact" and "Name" alone also read). */
  function readPerson(line) {
    const t = trim(line);
    const m = /^([^:,—–-]{1,80}?)\s*(?::|—|–|\s-\s|,)\s*(.+)$/.exec(t);
    return m ? { name: trim(m[1]), facts: trim(m[2]) } : { name: t.slice(0, 80), facts: "" };
  }
  const readStats = (s) => String(s || "").split(/,|\band\b/).map(trim).filter(Boolean).slice(0, 6);

  /** The steps of the journey, in order. Each says what it asks and whether it can be left out. */
  const STEPS = [
    { id: "void", title: "Nothing exists yet", ask: "Everything in this world will be what you say it is. No genre, no rules, no cast until you name them." },
    { id: "name", title: "Name it", ask: "What is this world called?", required: true },
    { id: "truth", title: "The first truth", ask: "What is already true before anyone moves?" },
    { id: "counts", title: "What it keeps count of", ask: "What can run out, grow, or be true or false here? One per line." },
    { id: "place", title: "Where it begins", ask: "Name the first place, and what someone standing there notices." },
    { id: "people", title: "Who is here", ask: "Who walks in this world? One per line: a name, then what's true of them." },
    { id: "law", title: "One law", ask: "What does this world do on its own, whatever anyone chooses?" },
    { id: "sky", title: "Its sky", ask: "How does this world look when you sit down at it? Pick a light and a weather, or leave it dark." },
    { id: "begin", title: "Your world", ask: "This is everything that exists. Nothing else does until you say so." },
  ];
  /* Invented examples only: a spark fills the box, and the owner keeps or changes it. */
  const SPARKS = {
    name: ["The Lantern Archipelago", "Hollowmere", "The Ninth Orbit", "A Kingdom Under Snow", "The Clockwork Bazaar", "Saltgrave"],
    truth: ["The sun has not risen in nine years, and the city runs on stored light.", "Every lie spoken aloud becomes a small, living bird.",
      "The last ship left the station. Nobody remembers who stayed behind.", "Rivers here flow uphill toward a mountain no one has climbed."],
    counts: ["Light 0 to 10, starts 6", "Supplies 4", "Suspicion 0 to 5, starts 0", "Map found yes/no", "Season: thaw, bloom, ember, frost", "Oxygen 0 to 100, starts 80"],
    place: [{ name: "The Bell Market", text: "Canvas stalls and a cracked bronze bell that rings by itself at dusk." },
      { name: "Dock Nine", text: "Rusted gantries, a hum in the floor, and a door marked DO NOT WAKE." },
      { name: "The Salt Steps", text: "White stone stairs down into fog. Something below keeps count." }],
    people: ["Ione: the last ferryman, owes a debt to the tide", "Wren: a cartographer who draws places before they exist", "Captain Odo: hears the engines dream"],
    stats: ["Nerve, Wits, Grace", "Grit, Heart", "Cunning, Courage, Lore"],
  };

  /** law(world, when, then) -> null if the law reads, else the reason it doesn't. */
  function checkLaw(w, when, then) {
    if (!trim(when) && !trim(then)) return null;
    if (!trim(when) || !trim(then)) return "A law needs both a when and a then.";
    const r = E.define(w, w.rev, { op: "addRule", item: { name: "The first law", when: trim(when), then: trim(then) } }, { now: w.createdAt });
    return r.ok ? null : r.error;
  }

  /** build(answers, opts) -> { ok, world, said[] } | { ok:false, step, error }. answers: { name, truth, counts (text),
      place:{ name, text, next }, people (text), stats (text), law:{ when, then }, look:{ palette, weather } }. said lists, in
      plain words, what exists. The look becomes ordinary presentation cues (backdrop.scene and weather), which only ever
      change how the table looks; opts.registry, when given, holds the palette and weather to what it lists. */
  function build(a, opts = {}) {
    a = a || {};
    const now = opts.now;
    const said = [];
    const name = trim(a.name);
    if (!name) return { ok: false, step: "name", error: "The world needs a name." };
    const fields = [];
    for (const l of lines(a.counts)) {
      const r = readField(l);
      if (!r.ok) return { ok: false, step: "counts", error: r.error };
      if (fields.some((f) => f.label.toLowerCase() === r.field.label.toLowerCase())) return { ok: false, step: "counts", error: `"${r.field.label}" is named twice.` };
      fields.push(r.field); said.push(`${r.field.label}: ${r.says}`);
    }
    const people = lines(a.people).map(readPerson).filter((p) => p.name);
    const c = E.createWorld({ name, premise: trim(a.truth), fields, characters: people.length ? people : [{ name: "" }], now, id: opts.id, seed: opts.seed });
    if (!c.ok) {
      const e = c.errors[0] || "The world couldn't be made.";
      return { ok: false, step: /character|name of|someone/i.test(e) && people.length ? "people" : /field|label|option|min|max/i.test(e) ? "counts" : "name", error: e };
    }
    let w = c.world;
    const def = (change, step) => { const r = E.define(w, w.rev, change, { now }); if (!r.ok) return { ok: false, step, error: r.error }; w = r.world; return null; };
    for (const s of readStats(a.stats)) {
      const f = def({ op: "addStat", stat: { label: s, type: "int", min: -3, max: 10, default: 1 } }, "people");
      if (f) return f;
    }
    if (readStats(a.stats).length) said.push(`Everyone is tested on ${readStats(a.stats).join(", ")}`);
    for (const p of people) said.push(`${p.name}${p.facts ? `: ${p.facts}` : ""}`);
    const place = a.place || {};
    if (trim(place.name)) {
      const f = def({ op: "addPlace", item: { name: trim(place.name), text: trim(place.text) } }, "place");
      if (f) return f;
      said.push(`It begins at ${trim(place.name)}`);
      if (trim(place.next)) {
        const g = def({ op: "addPlace", item: { name: trim(place.next), text: "", links: trim(place.name) } }, "place");
        if (g) return g;
        said.push(`A way leads on to ${trim(place.next)}`);
      }
    }
    const law = a.law || {};
    if (trim(law.when) || trim(law.then)) {
      const why = checkLaw(w, law.when, law.then);
      if (why) return { ok: false, step: "law", error: why };
      const f = def({ op: "addRule", item: { name: "The first law", when: trim(law.when), then: trim(law.then) } }, "law");
      if (f) return f;
      said.push(`Law: ${trim(law.when)}, ${trim(law.then)}`);
    }
    const look = readLook(a.look, opts.registry);
    if (look.error) return { ok: false, step: "sky", error: look.error };
    if (look.cues.length) {
      const f = def({ op: "setPresentation", cues: look.cues }, "sky");
      if (f) return f;
      said.push(look.says);
    }
    if (trim(place.name)) {
      const e = E.proposeEdit(w, "at", trim(place.name));
      if (!e.ok) return { ok: false, step: "place", error: e.errors[0] };
      const r = E.commit(w, w.rev, e, { now });
      if (!r.ok) return { ok: false, step: "place", error: r.error };
      w = r.world;
    }
    return { ok: true, world: w, said };
  }

  /** readLook({ palette, weather }, registry?) -> { cues, says } | { error }. Words only; nothing is checked against the
      page. Without a registry any short lowercase word passes (present() later drops what the registry doesn't list). */
  function readLook(look, reg) {
    const l = look || {}, palette = trim(l.palette).toLowerCase(), weather = trim(l.weather).toLowerCase();
    const opt = (id, key) => { const c = reg && Array.isArray(reg.capabilities) ? reg.capabilities.find((x) => x && x.id === id) : null; return c && c.params && c.params[key] && Array.isArray(c.params[key].options) ? c.params[key].options : null; };
    const ok = (v, list) => (list ? list.includes(v) : /^[a-z][a-z-]{0,23}$/.test(v));
    if (palette && !ok(palette, opt("backdrop.scene", "palette"))) return { error: `"${palette}" isn't a light this table can show.` };
    if (weather && weather !== "none" && !ok(weather, opt("weather", "kind"))) return { error: `"${weather}" isn't a weather this table can draw.` };
    const cues = [];
    if (palette) cues.push({ when: "always", cue: "backdrop.scene", params: { palette, glow: 0.6 } });
    if (weather && weather !== "none") cues.push({ when: "always", cue: "weather", params: { kind: weather, strength: 0.5 } });
    const says = palette && weather && weather !== "none" ? `Its sky: ${palette.replace(/-/g, " ")}, with ${weather}` : palette ? `Its sky: ${palette.replace(/-/g, " ")}` : weather && weather !== "none" ? `Its weather: ${weather}` : "";
    return { cues, says };
  }

  /** The law's "when" and "then" offered as taps, built only from what this world already has. */
  function lawSparks(a) {
    const when = ["every turn", "every 3 turns"], then = [];
    for (const l of lines(a && a.counts)) {
      const r = readField(l);
      if (!r.ok) continue;
      const f = r.field;
      if (f.type === "int") { when.push(`${f.label} <= ${Number.isFinite(f.min) ? f.min : 0}`); then.push(`${f.label} -1`); }
      else if (f.type === "boolean") { when.push(f.label); then.push(`toggle ${f.label}`); }
    }
    const pl = a && a.place && trim(a.place.name);
    if (pl) when.push(`at ${pl}`);
    if (pl && trim(a.place.next)) when.splice(2, 0, "every journey");
    then.push("fact: The world remembers");
    return { when: [...new Set(when)].slice(0, 6), then: [...new Set(then)].slice(0, 6) };
  }

  return { STEPS, SPARKS, readField, readPerson, readStats, readLook, build, lawSparks, checkLaw };
});
