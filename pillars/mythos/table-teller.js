/* Mythos storyteller (Duet, flagship increment on top of V4.1 31-MYTHOS-01/02/08).

   The storytelling architecture keeps three things apart:
     1. the authoritative world state, which only the engine changes, one confirmed revision at a time;
     2. the story, which a storyteller proposes as { narration, effects, facts, cues } and which the engine reads back
        through fromSuggestion(): effects in the table's own grammar, cues only from the capability registry;
     3. the presentation, which the stage plays from registered cues and never feeds back into the state.

   Storytellers (all optional except the first, none needs an account, a paid service or a network call):
     - "loom":   the offline storyteller. Deterministic: the same world, revision and intent always give the same
                 proposal. It reads the scene, the cast, their stats and bonds, the world's resources and its facts,
                 and proposes a check with consequences the player can read before confirming.
     - "device": a model the browser already runs on this device (the Prompt API's LanguageModel), used only when the
                 browser reports it "available". This file never starts a model download.
     - "paste":  any other AI the owner chooses. The table copies a self-contained brief; the owner pastes the answer
                 back. Malformed answers are read as far as they safely can be, and everything set aside is named.
   Whatever a storyteller says, nothing is saved until the player confirms the previewed turn. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./table-engine.js"));
  else root.MYTHOS_TELLER = factory(root.MYTHOS_WORLD);
})(typeof self !== "undefined" ? self : this, function (E) {
  "use strict";
  const lower = (s) => String(s == null ? "" : s).toLowerCase();
  const plain = (o) => !!o && typeof o === "object" && !Array.isArray(o) && Object.getPrototypeOf(o) === Object.prototype;
  const clean = (s, n) => String(s == null ? "" : s).replace(/[;\n\r]+/g, ", ").replace(/\s+/g, " ").trim().slice(0, n);
  const MAX_ANSWER = 20000;

  /* ---------- a seeded choice: same world, revision and intent, same story ---------- */
  function seeded(world, intent) {
    const h = E.sha256(`${world.id}|${world.rev}|${world.seed}|${lower(intent).trim()}`);
    let i = 0;
    return (n) => { const v = parseInt(h.slice((i * 6) % 54, (i * 6) % 54 + 6), 16); i++; return n > 0 ? v % n : 0; };
  }
  const pickOf = (rnd, list) => list[rnd(list.length)];

  /* ---------- reading an intent against the world ---------- */
  const KINDS = {
    mind: { words: /\b(search|look|read|study|find|listen|notice|think|navigate|plan|solve|decipher|remember|map|track|examine|inspect|scout|watch|learn|translate|investigate|chart|steer|spot)\w*/i,
      stat: /wit|mind|int|reason|lore|sense|wis|percep|know|insight|clever/i },
    body: { words: /\b(climb|fight|push|lift|swim|run|break|force|endure|carry|haul|repair|mend|row|jump|chase|hold|brace|dig|bail|patch|wrestle|sprint|hunt|forage|fish)\w*/i,
      stat: /grit|str|body|might|brawn|tough|endur|con|dex|agil|vigor|power/i },
    heart: { words: /\b(talk|persuade|comfort|sing|calm|convince|charm|ask|plead|bargain|lie|trust|promise|pray|console|reassure|tell|befriend|apolog|hum|soothe|negotiate|beg)\w*/i,
      stat: /heart|charm|cha|will|spirit|presence|soul|empath|nerve|faith|kind/i },
  };
  const COST = /health|\bhp\b|hull|food|suppl|stamina|sanity|light|torch|oil|water|morale|time|fuel|ammo|life|ration|hope|strength|integrity|armou?r/i;
  const GAIN = /gold|credit|coin|treasure|\bxp\b|clue|lore|reputation|favou?r|renown|secret|silver|score|insight|salvage|loot|relic|knowledge|evidence|charts?|maps?/i;
  const words = (s) => lower(s).split(/[^a-z0-9']+/).filter((w) => w.length > 2);
  const mentions = (text, name) => {
    const t = lower(text), n = lower(name);
    if (n && new RegExp(`(^|[^a-z0-9])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`).test(t)) return true;
    const w = words(name).filter((x) => !["the", "and", "of"].includes(x));
    return w.length > 0 && w.every((x) => t.includes(x));
  };

  function kindOf(intent) {
    for (const k of ["body", "heart", "mind"]) if (KINDS[k].words.test(intent)) return k;
    return null;
  }
  /** The scene as the storyteller sees it: who acts, where, with whom, and what the world can spend or gain. */
  /* names inside a check's branches: commas and semicolons would split the clause, so they become spaces */
  const MEND = /hull|armou?r|integrity|sails?|walls?|shields?|gear|ship|boat|cart|wagon|roof|fort|barricade/i;
  const FORAGE = /food|ration|suppl|water|provision|forage/i;
  const RUSH = /\b(?:rush|rushes|rushing|hurry|hurries|hurrying|race|races|racing|push on|pushes on|press on|presses on|cut corners|cuts corners|without stopping|run before|runs before)\b/i;
  /* deeds with consequences of their own: a lie can work now and come out later; harm done to a place is remembered
     there; rest mends people at the cost of supplies */
  const DECEIT = /\b(?:lie|lies|lying|lied)\s+to\b|\bbetray|\bdeceiv|\btricks?\b|\btricking\b|\bswindl|\bcheats?\b|\bcheating\b|\bsteals?\s+from\b|\bblames?\b|\bblaming\b/i;
  const HARM = [[/\b(?:smash|smashes|smashing)\b/i, "smashed things"], [/\b(?:wreck|wrecks|wrecking)\b/i, "wrecked things"],
    [/\b(?:burn|burns|burning)\s+(?:it\s+)?down\b|\bsets?\s+fire\b|\bsetting\s+fire\b/i, "set fires"], [/\b(?:tear|tears|tearing)\s+(?:it\s+)?down\b/i, "tore things down"],
    [/\b(?:loot|loots|looting|plunder|plunders|plundering|ransack|ransacks|ransacking)\b/i, "looted it"], [/\bdesecrat\w*/i, "desecrated it"], [/\bvandali[sz]\w*/i, "vandalised it"]];
  const HARMED = /\b(?:smashed things|wrecked things|set fires|tore things down|looted it|desecrated it|vandalised it)\b/i;
  /* what one person holds against another, by kind: a lie or betrayal, a theft, or being let down */
  const WRONGS = [
    ["deceit", /\b(?:deceived|betrayed|lied to|cheated|tricked) (?:them|him|her)\b/i, "deceived"],
    ["theft", /\b(?:stole\b[^.;]*?\bfrom|robbed) (?:them|him|her)\b/i, "robbed"],
    ["letdown", /\b(?:let (?:them|him|her) down|abandoned (?:them|him|her))\b/i, "let down"],
    /* R24: a promise broken, as the world recorded it (or as a memory an author wrote) */
    ["promise", /\bbroke (?:a|the|their|his|her|its) (?:promise|word)\b/i, "let down"]];
  const GRUDGE = new RegExp(WRONGS.map(([, re]) => re.source).join("|"), "i");
  const wrongOf = (m) => { const w = WRONGS.find(([, re]) => re.test(m)); return w ? w[0] : null; };
  const WRONGED = Object.fromEntries(WRONGS.map(([k, , v]) => [k, v]));
  const TRUSTED = /\bstood by (?:them|him|her)\b/i;
  /* amends: an apology that lands closes an old grudge; it is remembered too, and the newest memory between two people
     is the one that counts. After a deep rift, an accepted apology only begins the repair; a second one can finish it. */
  const AMENDS = /\b(?:apologi[sz](?:es|e|ing)|makes?\s+amends|making\s+amends|says?\s+sorry|saying\s+sorry|(?:asks?|asking|begs?|begging|seeks?|seeking)\s+(?:\S+\s+){0,3}?forgiveness)\b/i;
  const MENDED = /\bmade amends\b/i;
  const BEGUN = /\bbegan to make amends\b/i;
  /** When a fact entered the world, as a turn number, read from the kept log (undone revisions don't count); null when
      the log no longer shows it (it was set up with the world, or is older than the kept log). The k-th copy from the
      end of the facts is matched with the k-th addition from the end of the log. */
  function whenAdded(world, fact, fromEnd) {
    const undone = new Set((world.log || []).filter((e) => e.kind === "undo").map((e) => e.undoes));
    const adds = [];
    let turn = 0;
    for (const e of world.log || []) {
      if (e.kind === "undo" || undone.has(e.rev)) continue;
      if (e.kind === "turn" && Number.isSafeInteger(e.turn)) turn = e.turn;
      for (const f of e.factsAdded || []) if (f === fact) adds.push(turn);
    }
    const i = adds.length - 1 - fromEnd;
    return i >= 0 ? adds[i] : null;
  }
  /** ties(world, b, a): b's history with a, read only from what b remembers, oldest first.
      { open: [wrongs since they were last at peace], begun, amends (times a made amends before), closure, kind, memory }
      kind is how b stands toward a now: "grudge" (an open wrong), "trust", "mended" or null, as the newest memory says. */
  function ties(world, b, a) {
    const none = { open: [], begun: null, amends: 0, closure: null, kind: null, memory: null, history: [] };
    if (!b || !a || !E.memoriesOf) return none;
    const all = E.memoriesOf(world, b.name), facts = world.facts || [];
    const history = [];
    all.forEach((m, i) => {
      if (!mentions(m, a.name)) return;
      const kind = wrongOf(m) ? "wrong" : BEGUN.test(m) ? "begun" : MENDED.test(m) ? "mended" : TRUSTED.test(m) ? "trust" : null;
      if (!kind) return;
      const fact = `${b.name} remembers: ${m}`;
      const later = all.slice(i + 1).filter((x) => x === m).length;
      history.push({ m: m.replace(/[.!]$/, ""), kind, wrong: wrongOf(m), turn: facts.includes(fact) ? whenAdded(world, fact, later) : null });
    });
    /* R24: a promise a made to b and broke is a wrong b holds, on the turn it was broken, whether or not anyone wrote a
       memory of it; it takes its place among the memories by turn, so amends made after it can put it to rest */
    if (E.promisesOf) for (const v of E.promisesOf(world).filter((x) => x.state === "broken" && x.by === a.id && x.to === b.id && Number.isSafeInteger(x.at)).sort((x, y) => x.at - y.at)) {
      const entry = { m: `${a.name} broke the promise ${v.words} (by turn ${v.due})`, kind: "wrong", wrong: "promise", turn: v.at, promise: v.id };
      /* an author's own memory of the same breaking, on the same turn, is the same wrong: it isn't counted twice, and it
         is told with what was promised */
      const same = history.find((h) => h.wrong === "promise" && h.turn === v.at && !h.promise);
      if (same) { Object.assign(same, { m: entry.m, promise: v.id }); continue; }
      const i = history.findIndex((h) => h.turn !== null && h.turn > v.at);
      if (i < 0) history.push(entry); else history.splice(i, 0, entry);
    }
    let c = -1;
    for (let i = history.length - 1; i >= 0; i--) if (history[i].kind === "mended" || history[i].kind === "trust") { c = i; break; }
    const closure = c >= 0 ? history[c] : null;
    const after = history.slice(c + 1);
    const open = after.filter((x) => x.kind === "wrong");
    const lastWrong = open.length ? after.lastIndexOf(open[open.length - 1]) : -1;
    const begun = open.length ? after.slice(lastWrong + 1).filter((x) => x.kind === "begun").pop() || null : null;
    const amends = history.slice(0, c + 1).filter((x) => x.kind === "mended").length;
    const kind = open.length ? "grudge" : closure ? closure.kind : null;
    return { open, begun, amends, closure, kind, memory: open.length ? open[open.length - 1].m : closure ? closure.m : null, history };
  }
  /** A deep rift: a bond at -3 or lower, or on its own floor when the floor is higher than that. */
  const deepRift = (bond) => !!bond && (bond.value <= -3 || (Number.isFinite(bond.min) && bond.min > -3 && bond.value <= bond.min && bond.value < 0));
  /** The item a wrong was about, if a memory of it names one that still exists. */
  function takenIn(world, wrongs) {
    const items = (world.items || []).filter((x) => x.qty > 0);
    for (let i = wrongs.length - 1; i >= 0; i--) { const it = items.find((x) => mentions(wrongs[i].m, x.name)); if (it) return it; }
    return null;
  }
  const REST = /^(?:\S+\s+)?(?:rests?(?!\s+(?:her|his|their|its|my|our|a|an|the)\b)|camps?|sleeps?|makes?\s+camp|takes?\s+a\s+rest|beds?\s+down)\b|^(?:the party|the crew|we|everyone)\s+(?:rests?|camps?|sleeps?|makes?\s+camp)\b/i;
  const RESTORE = /health|\bhp\b|stamina|morale|hope|sanity|spirit|vigou?r|life|energy|fatigue|rest/i;
  const plainName = (n) => String(n || "").replace(/[,;]+/g, " ").replace(/\s+/g, " ").trim();
  function read(world, intent) {
    const marks = world.marks || {};
    const here = marks.at ? (world.places || []).find((p) => p.id === marks.at) : null;
    const cast = world.characters || [];
    const at = (c) => { const i = lower(intent).indexOf(lower(c.name)); return i < 0 ? 1e6 : i; };
    const named = cast.filter((c) => mentions(intent, c.name)).sort((x, y) => at(x) - at(y));
    const stats = (world.charFields || []).filter((f) => f.type === "int");
    /* an apology is a matter of the heart, however it is worded */
    const kind = AMENDS.test(intent) ? "heart" : kindOf(intent);
    let stat = null;
    if (stats.length) stat = (kind && stats.find((f) => KINDS[kind].stat.test(f.label))) || null;
    const statOf = (c, f) => (c && c.stats && Number.isSafeInteger(c.stats[f.id]) ? c.stats[f.id] : 0);
    let actor = named[0] || null;
    if (!actor && cast.length) {
      const by = stat || stats[0];
      actor = by ? cast.slice().sort((a, b) => statOf(b, by) - statOf(a, by))[0] : cast[0];
    }
    if (!stat && stats.length && actor) stat = stats.slice().sort((a, b) => statOf(actor, b) - statOf(actor, a))[0];
    const partner = named.find((c) => !actor || c.id !== actor.id) || null;
    const bond = partner && actor ? (world.relations || []).find((r) => (r.a === actor.id && r.b === partner.id) || (r.a === partner.id && r.b === actor.id)) : null;
    /* what the partner remembers of the actor: a grudge makes it harder, trust makes it easier */
    const tie = ties(world, partner, actor);
    const grudge = tie.kind === "grudge" ? tie.memory : null;
    const trust = tie.kind === "trust" ? tie.memory : null;
    const mended = tie.kind === "mended" ? tie.memory : null;
    const travel = (E.suggestActions(world, 40) || []).filter((s) => s.kind === "travel");
    const goTo = travel.find((s) => mentions(intent, s.label.replace(/^Go to /, "")));
    const ints = world.fields.filter((f) => f.type === "int");
    const room = (f, d) => { const v = world.values[f.id]; return d > 0 ? !Number.isFinite(f.max) || v < f.max : !Number.isFinite(f.min) || v > f.min; };
    const costs = ints.filter((f) => COST.test(f.label) && room(f, -1));
    const gains = ints.filter((f) => GAIN.test(f.label) && room(f, +1));
    const toggles = world.fields.filter((f) => f.type === "boolean" && world.values[f.id] !== true && words(f.label).some((w) => lower(intent).includes(w.replace(/(ed|s)$/, ""))));
    const memory = (world.facts || []).slice().reverse().find((f) => (here && mentions(f, here.name)) || (actor && mentions(f, actor.name))) || null;
    const quest = (world.quests || []).find((q) => (E.questState ? E.questState(world, world, q) === "open" : !(marks.done || []).includes(q.id))) || null;
    /* items: the one the intent names, and whatever lies here to be found */
    const isPlace = (id) => (world.places || []).some((p) => p.id === id);
    const items = (world.items || []).filter((x) => x.qty > 0);
    const item = items.filter((x) => mentions(intent, x.name)).sort((x, y) => lower(intent).indexOf(lower(x.name)) - lower(intent).indexOf(lower(y.name)))[0] || null;
    const lying = here ? items.filter((x) => x.holder === here.id) : [];
    const carried = item && (!item.holder || !isPlace(item.holder)) ? item : null;
    const scarred = here && actor && E.memoriesOf ? E.memoriesOf(world, here.name).filter((m) => mentions(m, actor.name) && HARMED.test(m)).pop() || null : null;
    return { tie, mended, scarred, here, actor, item, carried, lying, itemHere: item && here && item.holder === here.id ? item : null, partner, bond, grudge, trust, stat, kind, goTo, costs, gains, toggles, memory, quest, statOf, pending: marks.pending ? (world.events || []).find((e) => e.id === marks.pending) : null };
  }

  /* ---------- the offline storyteller ---------- */
  const MOOD = {
    mind: ["{a} goes quiet and reads the signs one at a time.", "{a} looks closer than anyone else would.", "{a} takes it slowly, piece by piece."],
    body: ["{a} sets their shoulders to it.", "{a} goes at it with both hands.", "{a} braces and pushes on."],
    heart: ["{a} chooses gentle words.", "{a} speaks plainly, then waits.", "{a} lowers their voice and tries."],
    none: ["{a} decides not to wait.", "{a} steps forward.", "{a} takes the moment."],
  };
  const firstSentence = (t) => { const m = /^(.{12,220}?[.!?])(\s|$)/.exec(String(t || "").trim()); return m ? m[1] : ""; };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  /** "Mara searches the planks" stays as written; "light the lamp" becomes "Mara sets out to light the lamp". */
  function deed(intent, actor, all) {
    if (all.some((c) => new RegExp(`^${esc(lower(c.name))}\\b`).test(lower(intent)))) return cap(intent) + ".";
    if (/^(we|i|they|the party|everyone)\b/i.test(intent)) return cap(intent) + ".";
    return `${actor} sets out to ${intent.charAt(0).toLowerCase() + intent.slice(1)}.`;
  }

  /** R31: "Orrin still wants The Lock key." for the actor's strongest open motive, read only from the model brief, and only
      in a world with motives. It is prose: it proposes nothing, and no motive is given, changed or ended by it. */
  function motiveLine(world, actor) {
    if (!actor || !(world.motives || []).length || !E.modelBrief) return "";
    const mine = (E.modelBrief(world, null).motives || []).map((x, i) => ({ x, i })).filter((y) => y.x.who === actor.name && y.x.state === "open");
    if (!mine.length) return "";
    const top = mine.sort((a, b) => (b.x.weight || 1) - (a.x.weight || 1) || a.i - b.i)[0].x;
    return `${actor.name} still ${top.motive.replace(/[.!]$/, "")}.`;
  }
  /** loom(world, intent) -> a suggestion { narration, effects, facts, cues, why } or { error }. Deterministic. */
  function loom(world, intent) {
    intent = clean(intent, 300).replace(/[.!?]+$/, "");
    const s = read(world, intent);
    if (s.pending) return { error: `"${s.pending.title}" is waiting for an answer first. Pick one of its choices.` };
    const rnd = seeded(world, intent);
    const why = [], effects = [], facts = [];
    const a = s.actor ? s.actor.name : "The party";
    const cast = world.characters || [];
    let told;
    if (!intent) {
      told = s.quest ? `${a} turns to the task at hand: ${s.quest.title.charAt(0).toLowerCase() + s.quest.title.slice(1)}.` : s.here ? `${a} looks around ${s.here.name} for what it is hiding.` : `${a} takes stock.`;
      why.push(s.quest ? `Nothing was asked, so ${a} turns to the open quest "${s.quest.title}".` : `Nothing was asked, so ${a} takes stock.`);
    } else told = deed(intent, a, cast);
    // R25: a trade is the party's own act, now, at a market where it is: told plainly ("buy Lamp oil at Market"), it
    // goes to the engine as it is, which checks the place, the price, the stock and the purse (or refuses, with why)
    const tr = E.readTrade ? E.readTrade(world, intent) : null;
    if (tr) return trade(world, intent, tr);
    // R24: a promise is the world's to keep: told plainly, it goes to the engine as it is, and the engine reads every
    // name, the condition and what keeping or breaking it does (or refuses it, with the reason). It is read before
    // travel, so "promises Sefa to come to Salt Stair" is a promise, not a journey.
    const vow = E.readPromise ? E.readPromise(world, intent) : null;
    if (vow) {
      if (vow.error) return { error: vow.error };
      effects.push(intent);
      why.push("A promise needs no luck to make. The world keeps it when its condition holds, counts it broken if its turn ends without it, and only the world's own consequences follow.");
      const named = (id) => { const x = cast.find((c) => c.id === id) || (world.places || []).find((p) => p.id === id) || (world.entities || []).find((e) => e.id === id); return x ? x.name : "them"; };
      return { narration: `${vow.by ? named(vow.by) : "The party"} gives ${named(vow.to)} their word.`, effects, facts, cues: [], why, source: "loom" };
    }
    // R30: a telling is the one way a person comes to know something by a turn's own action. Told plainly ("Mara tells
    // Sefa about The Tide's Hour"), it goes to the engine as it is, which checks that the teller knows it, the one told
    // doesn't yet and both are here (or refuses, with why). Only a world with something to learn reads one.
    const tl = E.readTell ? E.readTell(world, intent) : null;
    if (tl) return telling(world, intent, tl);
    // travel is a plain move; the world's own rules and events answer it
    if (s.goTo) {
      const where = s.goTo.label.replace(/^Go to /, "");
      effects.push(s.goTo.action);
      why.push(`${where} is a path from here, so the party goes, and the world's own rules and events meet them there.`);
      const narration = s.here ? `${a} leads the way out of ${s.here.name}, toward ${where}.` : `${a} leads the way toward ${where}.`;
      return { narration, effects, facts, cues: [], why, source: "loom" };
    }
    // a plain move of an item: picking up what lies here, or handing something over
    if (s.itemHere && /^(?:(?:\S+\s+)?(?:picks? up|takes?|gets?|grabs?|collects?))\b|^(pick up|take|get|grab|collect)\b/i.test(intent)) {
      effects.push(`get the ${s.itemHere.name}`);
      why.push(`The ${s.itemHere.name} lies right here, so ${a} simply takes it.`);
      return { narration: `${a} picks up the ${s.itemHere.name}.`, effects, facts, cues: [], why, source: "loom" };
    }
    // an apology means what the two of them have been through: see apology() below
    if (AMENDS.test(intent) && !DECEIT.test(intent)) return apology(world, s, intent, rnd, a, told);
    const giveTo = s.carried && /\b(?:give|hand|pass|toss)s?\b/i.test(intent) ? cast.find((c) => c.id !== s.carried.holder && mentions(intent, c.name) && (!s.actor || c.id !== s.actor.id || s.carried.holder)) : null;
    if (giveTo) {
      effects.push(`give the ${s.carried.name} to ${giveTo.name}`);
      why.push(`Handing over the ${s.carried.name} needs no luck, so it simply happens.`);
      return { narration: `${a} hands the ${s.carried.name} to ${giveTo.name}.`, effects, facts, cues: [], why, source: "loom" };
    }
    // rest: time passes, people mend, supplies are spent; no luck involved
    if (REST.test(intent)) return rest(world, s, a, why);
    // a test of the actor, with consequences drawn from what this world can spend and gain
    const parts = [];
    const scene = s.here ? firstSentence(s.here.text) : "";
    if (scene && rnd(2) === 0) parts.push(scene);
    parts.push(told, pickOf(rnd, MOOD[s.kind || "none"]).replace("{a}", a));
    if (s.memory && !(s.grudge || s.trust)) parts.push(/\sremembers:\s/.test(s.memory) ? `${s.memory.replace(/[.!]$/, "")}.` : `${a} remembers: ${s.memory.replace(/[.!]$/, "")}.`);
    if (s.grudge) parts.push(`${s.partner.name} hasn't forgotten: ${s.grudge.replace(/[.!]$/, "")}.`);
    else if (s.trust) parts.push(`${s.partner.name} remembers: ${s.trust.replace(/[.!]$/, "")}.`);
    else if (s.mended) parts.push(`${s.partner.name} has let the old hurt go.`);
    if (s.scarred) parts.push(`${s.here.name} remembers: ${s.scarred.replace(/[.!]$/, "")}.`);
    const want = motiveLine(world, s.actor); /* R31: what the one acting wants or fears most, in prose only, from the brief */
    if (want) parts.push(want);
    if (s.bond) parts.push(s.bond.value < 0 ? `${s.partner.name} keeps a careful distance.` : s.bond.value >= 3 ? `${s.partner.name} is right there with them.` : `${s.partner.name} watches to see how it goes.`);
    const success = [], failure = [];
    const consumes = s.carried && /\b(?:drink|drinks|eat|eats|burn|burns|throw|throws|spend|spends|use up|uses up|break|breaks)\b/i.test(intent);
    if (consumes) { effects.push(`use the ${s.carried.name}`); why.push(`${cap(intent.split(/\s+/).find((w) => /^(drink|eat|burn|throw|spend|use|break)/i.test(w)) || "using")} the ${s.carried.name} spends one.`); }
    const found = s.itemHere || (s.kind === "mind" && s.lying.length ? s.lying[rnd(s.lying.length)] : null);
    if (found) { success.push(`get the ${found.name}`); why.push(`The ${found.name} lies here, so success finds it and puts it in the pack.`); }
    /* a deed between two people (kindness, comfort, a lie) is staked on how they stand with each other: it wins or
       spends something material only when the intent names it ("Mara bargains with Ilo for Coin") */
    const social = !!(s.partner && s.actor && (s.kind === "heart" || DECEIT.test(intent)));
    const named = (f) => mentions(intent, f.label);
    const gains = social ? s.gains.filter(named) : s.gains, costs = social ? s.costs.filter(named) : s.costs;
    const gain = found || s.toggles[0] ? null : gains.length ? gains[rnd(gains.length)] : null;
    const cost = costs.length ? costs[rnd(costs.length)] : null;
    if (social && (s.gains.length || s.costs.length) && !gain && !cost) why.push(`This is between ${a} and ${s.partner.name}, so what's at stake is how they stand with each other, not anything the world spends or pays.`);
    if (s.toggles[0]) { success.push(`${s.toggles[0].label} = yes`); why.push(`You named "${s.toggles[0].label}", so success makes it so.`); }
    else if (gain) { success.push(`${gain.label} +${1 + rnd(2)}`); why.push(`${gain.label} is something this world lets you gain.`); }
    /* hurrying hides the bill: a rushed failure costs more, but only turns later, so it's foretold instead of paid now */
    const rushed = cost && RUSH.test(intent);
    if (rushed) { failure.push(`in 2 turns: ${cost.label} -2`); why.push(`Rushing hides the cost: if it goes wrong, ${cost.label} -2 comes due in 2 turns.`); }
    else if (cost) { failure.push(`${cost.label} -1`); why.push(`${cost.label} is what a failure here costs.`); }
    const lie = s.partner && s.actor && DECEIT.test(intent);
    if (lie) {
      const b = plainName(s.partner.name), x = plainName(s.actor.name);
      /* it works for now, but it comes out: the harm is foretold, one change each, and can't be hidden later */
      success.push(`in 3 turns: ${b} remembers: ${x} deceived them`);
      if (s.bond) success.push(`in 3 turns: ${x} and ${b} ${s.bond.label} -2`);
      failure.push(`${b} remembers: ${x} deceived them`);
      if (s.bond) failure.push(`${x} and ${b} ${s.bond.label} -2`);
      why.push(`A lie can work now and still come out: if it works, ${s.partner.name} learns of it in 3 turns${s.bond ? ` and their ${s.bond.label} falls by 2` : ""}; if it fails, at once.`);
    }
    if (!lie && s.bond) {
      success.push(`${s.actor.name} and ${s.partner.name} ${s.bond.label} +1`); failure.push(`${s.actor.name} and ${s.partner.name} ${s.bond.label} -1`);
      why.push(`${s.partner.name} is part of it, so their ${s.bond.label} with ${a} moves either way.`);
    }
    /* the people involved remember how it went, wherever they go next */
    if (!lie && s.partner && s.actor && (s.kind === "heart" || s.bond)) {
      const where = s.here ? ` at ${plainName(s.here.name)}` : "";
      success.push(`${plainName(s.partner.name)} remembers: ${plainName(s.actor.name)} stood by them${where}`);
      failure.push(`${plainName(s.partner.name)} remembers: ${plainName(s.actor.name)} let them down${where}`);
      why.push(`${s.partner.name} will remember how this went, and that changes how the next thing between them goes.`);
    }
    const harm = s.here && s.actor && !consumes ? HARM.find(([re]) => re.test(intent)) : null;
    if (harm) {
      success.push(`${plainName(s.here.name)} remembers: ${plainName(s.actor.name)} ${harm[1]}`);
      why.push(`${s.here.name} will remember what ${a} did here, and it will be harder for ${a} here from now on.`);
    }
    if (!success.length && s.actor && s.stat) {
      // nothing to gain: a success teaches the actor something instead
      success.push(`${s.actor.name} ${s.stat.label} +1`);
      why.push(`Nothing here is worth taking, so success sharpens ${a}'s ${s.stat.label}.`);
    }
    /* a grudge makes anything between them harder; an apology that has begun to be accepted softens it */
    const held = s.grudge ? (s.tie.begun ? 1 : 2) : 0;
    const vs = 10 + rnd(5) - (s.carried ? 2 : 0) + (held || (s.trust ? -1 : 0)) + (s.scarred ? 1 : 0);
    if (s.scarred) why.push(`${s.here.name} remembers what ${a} did here, so the bar is 1 higher.`);
    if (s.grudge) why.push(`${s.partner.name} remembers being ${WRONGED[s.tie.open[s.tie.open.length - 1].wrong]} by ${a}${s.tie.begun ? `, though ${a} has begun to make amends` : ""}, so the bar is ${held} higher.`);
    else if (s.trust) why.push(`${s.partner.name} remembers ${a} standing by them, so the bar is 1 lower.`);
    if (s.carried) why.push(`The ${s.carried.name} helps, so the bar is 2 lower.`);
    const branch = (success.length ? ` then ${success.join(", ")}` : "") + (failure.length ? ` else ${failure.join(", ")}` : "");
    const r2 = ["places", "charFields", "relations", "rules", "events", "quests", "items", "kinds", "entities", "agendas"].some((k) => Array.isArray(world[k]) && world[k].length);
    if (s.stat && s.actor && r2) {
      effects.push(`check ${s.stat.label} vs ${vs} with ${s.actor.name}${branch}`);
      why.unshift(s.kind && KINDS[s.kind].stat.test(s.stat.label) ? `This is a test of ${s.stat.label}, so ${a} rolls it against ${vs}.` : `${a}'s strongest stat is ${s.stat.label}, so that is what's tested, against ${vs}.`);
    } else if (branch) {
      effects.push(`roll d20 vs ${vs}${branch}`);
      why.unshift(`Chance decides it: a d20 against ${vs}.`);
    } else why.unshift("Nothing in this world is at stake here, so it is told as story only.");
    return { narration: clean(parts.join(" "), 600), effects, facts, cues: [], why, source: "loom" };
  }

  /* ---------- an apology: what it means comes from what the two of them have been through ----------
     Everything here is read from the world as it was recorded: what the partner remembers of the actor (the wrong and
     its kind, whether amends were made before and broken again, whether a first apology already began the repair),
     on which turn the wrong happened (from the log), their bond, where they stand, and what the actor carries. An
     apology is staked on the relationship: an accepted one moves the bond and is remembered; it never pays or costs
     anything material, and with nothing to forgive it is story only. */
  function apology(world, s, intent, rnd, a, told) {
    const why = [], effects = [], success = [], failure = [], parts = [];
    const scene = s.here ? firstSentence(s.here.text) : "";
    if (scene && rnd(2) === 0) parts.push(scene);
    parts.push(told, pickOf(rnd, MOOD.heart).replace("{a}", a));
    const story = (line) => { why.push(line); return { narration: clean(parts.join(" "), 600), effects, facts: [], cues: [], why, source: "loom" }; };
    if (!s.partner || !s.actor) return story("No one here is named to hear it, so the apology is told as story only.");
    const B = s.partner.name, tie = s.tie, bond = s.bond;
    if (!tie.open.length) {
      if (tie.kind === "mended") { parts.push(`${B} has already let the old hurt go.`); return story(`${B} already forgave ${a} (they remember: ${tie.memory}), so there is nothing left to put right, and it is told as story only.`); }
      if (tie.kind === "trust") { parts.push(`${B} only remembers ${a} standing by them.`); return story(`${B} remembers ${a} standing by them and holds nothing against them, so the apology changes nothing and is told as story only.`); }
      parts.push(`${B} has nothing to forgive.`);
      return story(`${B} remembers no wrong done by ${a}, so there is nothing to forgive, and the apology is told as story only.`);
    }
    const wrong = tie.open[tie.open.length - 1], x = plainName(s.actor.name), b = plainName(B);
    const repeat = tie.amends > 0, begun = !!tie.begun;
    parts.push(`${B} hasn't forgotten: ${wrong.m}.`);
    if (repeat) parts.push(`${a} has said sorry before.`);
    if (begun) parts.push(`${B} has already begun to soften.`);
    if (s.scarred) parts.push(`${s.here.name} remembers: ${s.scarred.replace(/[.!]$/, "")}.`);
    if (bond) parts.push(deepRift(bond) ? `${B} won't come close.` : bond.value < 0 ? `${B} keeps a careful distance.` : `${B} listens.`);
    /* the bar: each line says what moved it and why */
    let bar = 10 + rnd(5);
    const by = (n, line) => { bar += n; why.push(line); };
    by(2, `${B} remembers being ${WRONGED[wrong.wrong]} by ${a}, so the bar is 2 higher.`);
    if (tie.open.some((w) => w.wrong === "deceit")) by(1, "A lie is harder to forgive than being let down, so the bar is 1 higher still.");
    if (tie.open.length > 1) { const n = Math.min(2, tie.open.length - 1); by(n, `It isn't the only wrong left unmended (${tie.open.length} since they were last at peace), so the bar is ${n} higher.`); }
    if (repeat) by(2, `${a} made amends ${tie.amends === 1 ? "once" : `${tie.amends} times`} before and then wronged ${B} again, so sorry counts for less: the bar is 2 higher.`);
    if (begun) by(-2, `${B} already accepted a first apology (they remember: ${tie.begun.m}), so this one meets them halfway: the bar is 2 lower.`);
    const since = wrong.turn === null ? null : world.turns - wrong.turn;
    if (since !== null && since <= 1) by(-1, `${since === 0 ? "It has only just happened" : "It happened only a turn ago"}, and owning up straight away makes the bar 1 lower.`);
    else if (since !== null && since >= 10) by(1, `It was left to fester for ${since} turns, so the bar is 1 higher.`);
    if (s.here && mentions(wrong.m, s.here.name)) by(-1, `${a} says it at ${s.here.name}, where it happened, so the bar is 1 lower.`);
    if (s.scarred) by(1, `${s.here.name} remembers what ${a} did here, so the bar is 1 higher.`);
    /* what the wrong was about, and anything offered with the words: a gift changes hands only if the apology is accepted */
    const ours = (it) => !!it && it.qty > 0 && (!it.holder || it.holder === s.actor.id);
    const movable = (it) => plainName(it.name) === it.name;
    const taken = takenIn(world, tie.open), gift = ours(s.carried) ? s.carried : null;
    if (gift && taken && gift.id === taken.id) {
      by(-3, `${a} gives back the ${gift.name} the wrong was about, so the bar is 3 lower; if ${B} accepts, the ${gift.name} is theirs again.`);
      if (movable(gift)) success.push(`give the ${gift.name} to ${b}`);
    } else {
      if (ours(taken)) by(2, `${a} still has the ${taken.name} the wrong was about, so the bar is 2 higher: giving it back would say more than words.`);
      if (gift) {
        by(-1, `${a} offers the ${gift.name} with the words; a gift helps a little (the bar is 1 lower) but doesn't buy forgiveness. If ${B} accepts, it goes to them.`);
        if (movable(gift)) success.push(`give the ${gift.name} to ${b}`);
      }
    }
    /* acceptance: a deep rift only begins to heal; amends made again count for less; a refused repeat costs trust */
    const where = s.here ? ` at ${plainName(s.here.name)}` : "";
    const up = bond && !repeat && !(Number.isFinite(bond.max) && bond.value >= bond.max);
    const down = bond && repeat && !(Number.isFinite(bond.min) && bond.value <= bond.min);
    const rise = up ? ` and their ${bond.label} rises by 1` : "";
    if (deepRift(bond) && !begun) {
      success.push(`${b} remembers: ${x} began to make amends${where}`);
      why.push(`Their ${bond.label} is ${bond.value}, a deep rift: if ${B} accepts the words, the repair only begins${rise}, and the grudge stays open until a second sincere try.`);
    } else if (repeat) {
      success.push(`${b} remembers: ${x} made amends again${where}`);
      why.push(`If ${B} accepts, the grudge is put to rest once more${bond ? `, but their ${bond.label} doesn't rise` : ""}: words broken once don't rebuild trust.`);
    } else {
      success.push(`${b} remembers: ${x} made amends${where}`);
      why.push(`${B} holds a grudge against ${a}. If the apology lands, it is put to rest${rise}${begun ? ", finishing what the first apology began" : ""}; if not, nothing more is broken between them.`);
    }
    if (up) success.push(`${x} and ${b} ${bond.label} +1`);
    if (down) { failure.push(`${x} and ${b} ${bond.label} -1`); why.push(`If ${B} won't accept it, ${a}'s word is worth less again: their ${bond.label} falls by 1.`); }
    else if (repeat || (deepRift(bond) && !begun)) why.push(`If ${B} won't accept it, nothing more is broken between them.`);
    const vs = Math.max(2, bar);
    const branch = ` then ${success.join(", ")}` + (failure.length ? ` else ${failure.join(", ")}` : "");
    const r2 = ["places", "charFields", "relations", "rules", "events", "quests", "items", "kinds", "entities", "agendas"].some((k) => Array.isArray(world[k]) && world[k].length);
    if (s.stat && r2) {
      effects.push(`check ${s.stat.label} vs ${vs} with ${s.actor.name}${branch}`);
      why.unshift(KINDS.heart.stat.test(s.stat.label) ? `An apology tests ${s.stat.label}: ${a} rolls it against ${vs}, and success means ${B} accepts the words.` : `${a}'s strongest stat is ${s.stat.label}, so that is what's tested, against ${vs}; success means ${B} accepts the words.`);
    } else {
      effects.push(`roll d20 vs ${vs}${branch}`);
      why.unshift(`Whether ${B} accepts it is left to chance: a d20 against ${vs}.`);
    }
    return { narration: clean(parts.join(" "), 600), effects, facts: [], cues: [], why, source: "loom" };
  }

  /* rest: the most worn thing a rest restores comes back by up to 2, and one supply is spent if this world keeps any */
  function rest(world, s, a, why) {
    const ints = world.fields.filter((f) => f.type === "int");
    const v = (f) => world.values[f.id];
    const worn = ints.filter((f) => RESTORE.test(f.label) && Number.isFinite(f.max) && v(f) < f.max)
      .sort((x, y) => (v(x) - x.max) / Math.max(1, x.max - (Number.isFinite(x.min) ? x.min : 0)) - (v(y) - y.max) / Math.max(1, y.max - (Number.isFinite(y.min) ? y.min : 0)))[0] || null;
    const food = ints.find((f) => FORAGE.test(f.label) && (!Number.isFinite(f.min) || v(f) > f.min)) || null;
    const effects = [];
    const where = s.here ? ` at ${s.here.name}` : "";
    if (!worn) {
      why.push("No one here needs the rest, so it passes as story only.");
      return { narration: `${a} calls a halt${where}, but no one is tired enough to need it.`, effects, facts: [], cues: [], why, source: "loom" };
    }
    effects.push(`${worn.label} +${Math.min(2, worn.max - v(worn))}`);
    why.push(`Rest restores ${worn.label}, the most worn thing a rest can mend.`);
    if (food) { effects.push(`${food.label} -1`); why.push(`Resting eats into ${food.label}.`); }
    else why.push("This world keeps no supplies, so the rest costs nothing.");
    return { narration: `${a} calls a halt${where}, and the party rests while time goes by.`, effects, facts: [], cues: [], why, source: "loom" };
  }

  /* R25: a trade, read by the engine. The loom adds no luck and no price of its own: it previews the told words, and
     either they pass as they are (the engine's own trade beat says what changes hands and what is left) or the
     engine's reason is given back. Only a world with a market reads a trade at all. */
  const TRADE_DOES = { buy: "buys", purchase: "purchases", sell: "sells", trade: "trades", swap: "swaps", barter: "barters" };
  function trade(world, intent, tr) {
    if (tr.error) return { error: tr.error };
    const p = E.step(world, intent);
    if (!p.ok) return { error: (p.errors || [])[0] || "That trade can't be made here." };
    const beat = (p.story || []).find((b) => b.kind === "trade");
    const why = ["A trade needs no luck: it is the market's own price, paid now, where the party is, if the party can pay and the market has some left."];
    if (beat) why.push(beat.text);
    const verb = lower(/^\S+/.exec(intent)[0]);
    return { narration: `The party ${TRADE_DOES[verb] || "trades"} ${intent.replace(/^\S+\s+/, "")}.`, effects: [intent], facts: [], cues: [], why, source: "loom" };
  }

  /* R30: a telling, read by the engine. No luck and no narration that teaches: the narration only sets the scene, and
     the told words go to the engine as they are, as the effect. */
  function telling(world, intent, tl) {
    if (tl.error) return { error: tl.error };
    const p = E.step(world, intent);
    if (!p.ok) return { error: (p.errors || [])[0] || "That can't be told here." };
    const by = tl.by ? tl.byName : "The party";
    if (tl.party) /* R33: told to the party */
      return { narration: tl.asked ? `The party puts the question to ${tl.byName}.` : `${tl.byName} gathers the party close and speaks quietly.`, effects: [intent], facts: [], cues: [],
        why: [`A telling needs no luck: ${tl.byName} knows ${tl.name}, it is something that can be told, the party doesn't know it yet, and ${tl.byName} is here. The party comes to know it.`], source: "loom" };
    return { narration: `${by} draws ${tl.toName} aside and speaks quietly.`, effects: [intent], facts: [], cues: [],
      why: [`A telling needs no luck: ${tl.by ? tl.byName : "the party"} knows ${tl.name}, ${tl.toName} doesn't yet, and both are here. Only ${tl.toName} comes to know it.`], source: "loom" };
  }

  /* R24/R25 offers, only in a world that has markets or kinds of promise, and only what the engine would take right
     now: every intent here is previewed by the engine (step) before it is offered. */
  const previews = (world, action) => { try { return E.step(world, action).ok === true; } catch (_) { return false; } };
  function tradeOffers(world) {
    if (!E.tradeHere || !(world.markets || []).length) return [];
    const out = [];
    for (const mk of E.tradeHere(world)) for (const g of mk.goods) {
      if (g.reason || !previews(world, g.action)) continue;
      const buying = g.side === "offers", left = typeof g.left === "number" ? `, ${g.left} ${buying ? "left" : "wanted"}` : "";
      out.push({ label: `${buying ? "Buy" : "Sell"} ${g.what} for ${g.price} ${g.in}`, intent: g.action, kind: buying ? "buy" : "sell",
        why: `${mk.who} ${buying ? "sells" : "buys"} ${g.what} for ${g.price} ${g.in}${left}; the party has ${buying ? `${g.purse} ${g.in}` : `${g.have} ${g.what}`}.` });
    }
    return out;
  }
  /* a promise someone here could make, of one of the world's own kinds, to someone or somewhere present: a person of the
     party, the place the party is at, or a codex entry standing there. The goal is one the world can check that doesn't
     hold yet: bringing them a thing, coming to a place, or learning something. */
  const PROMISE_IN = 3;
  function promiseOffers(world, me, a, max) {
    if (!E.readPromise || !(world.promiseKinds || []).length) return [];
    const marks = world.marks || {}, cast = world.characters || [];
    const owed = new Set((E.promisesOf ? E.promisesOf(world) : []).filter((v) => v.state === "open" && v.by === me.id).map((v) => v.to));
    const bound = (c) => (world.relations || []).some((r) => (r.a === me.id && r.b === c.id) || (r.b === me.id && r.a === c.id));
    const others = cast.filter((c) => c.id !== me.id);
    const here = marks.at ? (world.places || []).find((p) => p.id === marks.at) : null;
    const whom = [...others.filter(bound), ...others.filter((c) => !bound(c)), ...(here ? [here] : []),
      ...(here ? (world.entities || []).filter((e) => e.place === here.id) : [])].filter((x) => !owed.has(x.id) && plainName(x.name) === x.name);
    const items = (world.items || []).filter((x) => x.qty > 0 && plainName(x.name) === x.name);
    const isPlace = (id) => (world.places || []).some((p) => p.id === id);
    const carried = items.filter((x) => !x.holder || x.holder === me.id), elsewhere = items.filter((x) => x.holder && x.holder !== me.id && isPlace(x.holder));
    const places = (world.places || []).filter((p) => (!here || p.id !== here.id) && plainName(p.name) === p.name);
    const unknown = (world.knowledge || []).filter((k) => !(marks.known || []).includes(k.id) && plainName(k.name) === k.name);
    const kinds = world.promiseKinds, out = [];
    for (const to of whom) {
      if (out.length >= max) break;
      const person = cast.some((c) => c.id === to.id);
      const goals = [
        ...(person ? [...carried, ...elsewhere].filter((x) => x.holder !== to.id).map((x) => [`bring the ${x.name}`, `the ${x.name}`]) : []),
        ...(person ? places.map((p) => [`come to ${p.name}`, `to come to ${p.name}`]) : []),
        ...unknown.map((k) => [`learn ${k.name}`, `to learn ${k.name}`]),
      ];
      let hit = null;
      for (const [what, said] of goals) {
        for (const k of kinds) {
          const intent = `${a} promises ${to.name} to ${what} within ${PROMISE_IN} turns${kinds.length > 1 ? ` as ${k.name}` : ""}`;
          const v = E.readPromise(world, intent);
          if (!v || v.error || v.kind !== k.id || !previews(world, intent)) continue;
          hit = { label: `Promise ${to.name} ${said}`, intent, kind: "promise", why: `${kinds.length > 1 ? `As ${k.name}: kept` : "Kept"} once ${v.cond}, broken if ${PROMISE_IN} turns pass without it${k.text ? `. ${k.text}` : "."}` };
          break;
        }
        if (hit) break;
      }
      if (hit) out.push(hit);
    }
    return out;
  }

  /* R30: what this person knows that someone present doesn't yet: "Tell Sefa about The Tide's Hour", the other people of
     the party first, then codex entries standing here. Only in a world with something to learn, only once the person
     knows something of their own, and only what the engine would take now (each intent is previewed). */
  function tellOffers(world, me, a, max) {
    if (!E.readTell || !E.mindsOf || !(world.knowledge || []).length) return [];
    const mine = (E.mindsOf(world).find((x) => x.id === me.id) || { knows: [] }).knows;
    if (!mine.length) return [];
    const at = (world.marks || {}).at || "", places = (world.places || []).length;
    const whom = [...(world.characters || []).filter((c) => c.id !== me.id),
      ...(world.entities || []).filter((e) => (places ? !!at && e.place === at : true))].filter((x) => plainName(x.name) === x.name);
    const out = [];
    for (const name of mine) {
      if (plainName(name) !== name) continue;
      for (const to of whom) {
        if (out.length >= max) return out;
        const intent = `${a} tells ${to.name} about ${name}`, tl = E.readTell(world, intent);
        if (!tl || tl.error || !previews(world, intent)) continue;
        out.push({ label: `Tell ${to.name} about ${name}`, intent, kind: "tell", why: `${a} knows ${name}; ${to.name} doesn't yet.` });
      }
    }
    return out;
  }

  /* R33: "Ask Old Bren about The toll rate": someone here who knows something that can be told, which the party doesn't
     know yet. Only in a world that marks something tellable, and only what the engine would take now (previewed first). */
  function askOffers(world, me, max) {
    if (!E.readTell || !E.mindsOf || !E.canTell || !(world.knowledge || []).some((k) => k.tellable === true)) return [];
    const out = [];
    for (const x of E.mindsOf(world)) {
      if (x.id === me.id || plainName(x.who) !== x.who) continue;
      for (const name of E.canTell(world, x).canTell || []) {
        if (out.length >= max) return out;
        if (plainName(name) !== name) continue;
        const intent = `ask ${x.who} about ${name}`, tl = E.readTell(world, intent);
        if (!tl || tl.error || !previews(world, intent)) continue;
        out.push({ label: `Ask ${x.who} about ${name}`, intent, kind: "ask", why: `${x.who} knows ${name} and is here; the party doesn't know it yet.` });
      }
    }
    return out;
  }

  /* ---------- what a person in the scene could do: a few told intents built from the world as it stands ----------
     offers(world, charId) -> [{ label, intent, kind, why }]. Each intent goes to the storyteller like typed words, so
     nothing here changes the world; it only reads the scene: where they are, who they're bound to, what they remember. */
  function offers(world, charId, max = 4) {
    const cast = world.characters || [], me = cast.find((c) => c.id === charId);
    if (!me) return [];
    const marks = world.marks || {};
    if (marks.pending) return [];
    const here = marks.at ? (world.places || []).find((p) => p.id === marks.at) : null;
    const stats = (world.charFields || []).filter((f) => f.type === "int");
    const has = (k) => stats.some((f) => KINDS[k].stat.test(f.label));
    const a = plainName(me.name), out = [];
    const add = (label, intent, kind, why) => { if (!out.some((o) => o.intent === intent)) out.push({ label, intent, kind, why }); };
    /* the people they're bound to come first: what they remember of each other decides the offer */
    const bonds = (world.relations || []).filter((r) => r.a === me.id || r.b === me.id)
      .map((r) => ({ r, other: cast.find((c) => c.id === (r.a === me.id ? r.b : r.a)) })).filter((x) => x.other);
    for (const { r, other } of bonds.slice(0, 2)) {
      const b = plainName(other.name);
      const t = ties(world, other, me);
      if (t.open.length) {
        /* what an apology would mean decides how it is offered */
        const wronged = WRONGED[t.open[t.open.length - 1].wrong], taken = takenIn(world, t.open);
        if (taken && taken.qty > 0 && (!taken.holder || taken.holder === me.id) && plainName(taken.name) === taken.name)
          add(`Give back the ${taken.name} and make amends with ${b}`, `${a} gives back the ${taken.name} to ${b} and apologizes`, "heart", `${b} remembers being ${wronged}, and ${a} still has the ${taken.name}.`);
        else if (t.begun) add(`Try again to make amends with ${b}`, `${a} apologizes again to ${b}`, "heart", `${b} has begun to forgive, but not fully.`);
        else if (t.amends) add(`Make amends with ${b} once more`, `${a} apologizes to ${b} once more`, "heart", `${a} made amends before and then wronged ${b} again.`);
        else add(`Make amends with ${b}`, `${a} apologizes to ${b}`, "heart", `${b} remembers being ${wronged}.${deepRift(r) ? ` Their ${r.label} is so low that it can only begin the repair.` : ""}`);
      } else if (r.value < 0) add(`Talk it out with ${b}`, `${a} talks with ${b}`, "heart", `Their ${r.label} is low.`);
      else add(`Comfort ${b}`, `${a} comforts ${b}`, "heart", `${b} is close by.`);
    }
    if (here && has("mind")) add(`Search ${plainName(here.name)}`, `${a} searches ${plainName(here.name)}`, "mind", "Someone sharp might find what lies here.");
    /* the most worn-down thing that hands can fix: mend what is built, forage for what is eaten */
    const fixable = world.fields.filter((f) => f.type === "int" && (MEND.test(f.label) || FORAGE.test(f.label)) && Number.isFinite(f.max) && world.values[f.id] < f.max);
    const worn = fixable.sort((x, y) => (world.values[x.id] - x.max) - (world.values[y.id] - y.max))[0];
    if (worn && has("body")) {
      const n = plainName(worn.label);
      if (MEND.test(worn.label)) add(`Mend the ${n}`, `${a} repairs the ${n}`, "body", `${worn.label} is below its best.`);
      else add(`Forage for ${n}`, `${a} forages for ${lower(n)}`, "body", `${worn.label} is running low.`);
    }
    const tired = world.fields.find((f) => f.type === "int" && RESTORE.test(f.label) && Number.isFinite(f.max) && world.values[f.id] <= f.max / 2);
    if (tired) add("Make camp", `${a} makes camp`, "rest", `${tired.label} is low.`);
    if (!here && has("mind")) add("Look around", `${a} looks around`, "mind", "");
    /* R24/R25: trades and promises, only where the world has them and the engine would take them now. One of each is
       kept within the limit (after the person's own first offers), the rest follow if there is room. */
    const extra = [...tradeOffers(world), ...promiseOffers(world, me, a, 2), ...tellOffers(world, me, a, 2), ...askOffers(world, me, 2)].filter((o) => !out.some((x) => x.intent === o.intent));
    if (!extra.length) return out.slice(0, max);
    const keep = [extra.find((o) => o.kind === "buy") || extra.find((o) => o.kind === "sell"), extra.find((o) => o.kind === "promise"), extra.find((o) => o.kind === "tell") || extra.find((o) => o.kind === "ask")].filter(Boolean).slice(0, max);
    return [...out.slice(0, max - keep.length), ...keep, ...extra.filter((o) => !keep.includes(o))].slice(0, max);
  }

  /* ---------- the brief for any other storyteller ---------- */
  const SCHEMA = {
    type: "object", additionalProperties: false, required: ["narration", "effects"],
    properties: {
      narration: { type: "string", maxLength: 600 },
      effects: { type: "array", maxItems: 8, items: { type: "string", maxLength: 300 } },
      facts: { type: "array", maxItems: 4, items: { type: "string", maxLength: 240 } },
      cues: { type: "array", maxItems: 6, items: { type: "object", properties: { cue: { type: "string" }, params: { type: "object" } }, required: ["cue"] } },
    },
  };
  function prompt(world, registry, intent, opts = {}) {
    const brief = E.modelBrief(world, registry, opts);
    return [
      "You are the storyteller for an invented world that a player is running on their own device.",
      "Tell what happens next in a few vivid sentences, and propose its consequences in the world's own grammar.",
      "Rules:",
      "- Answer with one JSON object only, shaped like the \"answer\" field of the brief. No other text.",
      "- \"narration\" is story only. It must not itself change anything.",
      "- Every item of \"effects\" is one change, written exactly in one of the \"grammar\" forms, using only names that appear in the brief.",
      "- Use \"cues\" only with ids listed in the brief's \"cues\". Leave out anything else.",
      "- Respect each value's min and max. Don't invent fields, people, places or stats.",
      "- Only the forms under \"grammar\" exist in this world; the brief's \"cannot\" lists what no answer may do. The world's weather and light are its own, never the real world's.",
      "- Let deeds have consequences that last: a lie or betrayal that works can come out later (\"in 3 turns: <person> remembers: <who> deceived them\"); harm done to a place can be remembered there (\"<place> remembers: <what happened>\"); rest can restore what is worn and spend a supply; a sincere apology to someone who holds a grudge can close it (\"<person> remembers: <who> made amends\"), but after a deep rift it may only begin the repair (\"<person> remembers: <who> began to make amends\"), an apology after earlier amends were broken counts for less, and an apology with nothing to forgive changes nothing; the newest memory between two people is the one that counts. Deeds between people (comfort, apologies, kindness) move bonds and memories, not coin or supplies, unless the player names them.",
      brief.promises ? "- This world keeps promises (\"promises\" in the brief). One can be proposed as an effect, \"<Name> promises <Who> to <what> by turn N\" (or \"that <condition>\", \"within N turns\"), only to someone the brief names and only of something the world can check. The world alone keeps or breaks it, and only its own consequences follow; a promise broken to someone is a wrong they hold, which a later apology is weighed against." : null,
      brief.trade ? "- This world has markets (\"trade\" in the brief). A trade can be proposed as an effect, \"buy [N] <Good> [at <Market>]\", \"sell [N] <Good> [at <Market>]\" or \"trade N <Thing> for <Good> [at <Market>]\" (the forms under \"grammar\"), only with a market marked \"here\" and only for what it sells or buys, at its own price, if the party can pay. Prices, stock and what a market deals in are its own; a trade is never told in narration, foretold or left to a roll." : null,
      brief.minds && brief.minds.length ? "- People here know things of their own (\"minds\" in the brief). Someone can pass on what they know only as an effect, \"<Name> tells <Name> about <something>\", when both are present; it is never told in narration, and no one comes to know anything by an effect that says they learn it." : null,
      brief.minds && brief.minds.some((x) => x.canTell) ? "- Someone here can tell the party what they know (\"canTell\" in \"minds\"), only as an effect, \"<Name> tells the party about <something>\" (or the party's \"ask <Name> about <something>\"), and only for what is listed there; it is never told in narration." : null, /* R33 */
      brief.motives && brief.motives.length ? "- People here want or fear things (\"motives\" in the brief). Let them colour how people speak and act in the narration, but never give anyone a motive, change one or end one, in narration or as an effect: a motive is the author's, it ends only when what it names comes about in the world, and people act on one only as the world draws it." : null,
      brief.laws ? "- This world has laws and customs (\"laws\" in the brief). Never declare one broken or honoured, in narration or as an effect: the world judges the party's deeds against them where they hold and names what follows. A character may warn of one or tempt the party to break it." : null,
      brief.waiting ? `- An event is waiting: "${brief.waiting.event}". The only allowed effect is "choose N" for one of its choices.` : null,
      "",
      `The player's intent: ${clean(intent, 300) || "(none, so choose what happens next)"}`,
      "",
      "The brief:",
      JSON.stringify(brief, null, 1),
    ].filter((x) => x !== null).join("\n");
  }

  /* ---------- reading an answer safely ---------- */
  function firstObject(t) {
    const start = t.indexOf("{");
    if (start < 0) return null;
    let depth = 0, str = false, esc = false;
    for (let i = start; i < t.length; i++) {
      const c = t[i];
      if (str) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') str = false; continue; }
      if (c === '"') str = true;
      else if (c === "{") depth++;
      else if (c === "}" && --depth === 0) return t.slice(start, i + 1);
    }
    return null;
  }
  /** parse(text) -> { ok, suggestion, notes } | { ok:false, error }. Never throws; never trusts the shape it's given. */
  function parse(text) {
    if (typeof text !== "string" || !text.trim()) return { ok: false, error: "The answer is empty." };
    if (text.length > MAX_ANSWER) return { ok: false, error: `The answer is over ${MAX_ANSWER} characters, so it wasn't read.` };
    const notes = [];
    let t = text.trim().replace(/^```[a-z]*\s*/i, "").replace(/```\s*$/, "");
    let raw = firstObject(t), obj = null;
    if (!raw) return { ok: false, error: "There's no JSON object in the answer." };
    try { obj = JSON.parse(raw); } catch (_) {
      const fixed = raw.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/,\s*([}\]])/g, "$1");
      try { obj = JSON.parse(fixed); notes.push("The answer's JSON was slightly malformed (curly quotes or trailing commas) and was repaired."); }
      catch (e) { return { ok: false, error: "The answer's JSON couldn't be read: " + String(e.message || e).slice(0, 120) }; }
    }
    if (raw.length < t.length - 4) notes.push("Text around the JSON object was ignored.");
    if (!plain(obj)) return { ok: false, error: "The answer isn't a JSON object." };
    const out = {};
    for (const k of Object.keys(obj)) if (!["narration", "effects", "facts", "cues"].includes(k)) notes.push(`"${clean(k, 40)}" isn't part of the answer, so it was set aside.`);
    if (obj.narration !== undefined) { if (typeof obj.narration === "string") out.narration = obj.narration; else notes.push("The narration wasn't text, so it was set aside."); }
    for (const k of ["effects", "facts"]) {
      if (obj[k] === undefined) continue;
      const list = typeof obj[k] === "string" ? [obj[k]] : Array.isArray(obj[k]) ? obj[k] : null;
      if (!list) { notes.push(`"${k}" wasn't a list, so it was set aside.`); continue; }
      const ok = list.filter((x) => typeof x === "string" && x.trim());
      if (ok.length < list.length) notes.push(`${list.length - ok.length} of the ${k} weren't text and were set aside.`);
      out[k] = ok.slice(0, k === "effects" ? 8 : 4);
      if (ok.length > out[k].length) notes.push(`Only the first ${out[k].length} ${k} were kept.`);
    }
    if (obj.cues !== undefined) {
      if (!Array.isArray(obj.cues)) notes.push("\"cues\" wasn't a list, so it was set aside.");
      else out.cues = obj.cues.filter((c) => plain(c) && typeof c.cue === "string").slice(0, 6).map((c) => ({ cue: c.cue, params: plain(c.params) ? c.params : {} }));
    }
    if (!out.narration && !(out.effects || []).length && !(out.facts || []).length) return { ok: false, error: "The answer has no narration, effects or facts to use.", notes };
    return { ok: true, suggestion: out, notes };
  }

  /* ---------- storytellers ---------- */
  function deviceModel() { const g = typeof globalThis !== "undefined" ? globalThis : {}; return g.LanguageModel && typeof g.LanguageModel.availability === "function" ? g.LanguageModel : null; }
  /** "available" | "downloadable" | "downloading" | "unavailable" | "absent". Never starts a download. */
  async function deviceStatus() {
    const LM = deviceModel();
    if (!LM) return "absent";
    try { const s = await LM.availability({ expectedInputs: [{ type: "text", languages: ["en"] }], expectedOutputs: [{ type: "text", languages: ["en"] }] }); return typeof s === "string" ? s : "unavailable"; }
    catch (_) { return "unavailable"; }
  }
  /** Asks the on-device model, only when the browser says it's ready. Resolves to parse()'s shape; never throws. */
  async function device(world, registry, intent, opts = {}) {
    if ((await deviceStatus()) !== "available") return { ok: false, error: "No on-device model is ready in this browser." };
    const LM = deviceModel();
    let session = null;
    try {
      session = await LM.create({ signal: opts.signal, initialPrompts: [{ role: "system", content: "You tell stories for an invented tabletop world and answer only with the JSON the user asks for." }] });
      const out = await session.prompt(prompt(world, registry, intent, opts), { responseConstraint: SCHEMA, signal: opts.signal });
      const r = parse(String(out));
      return r.ok ? { ...r, suggestion: { ...r.suggestion, source: "device" } } : r;
    } catch (e) {
      return { ok: false, error: e && e.name === "AbortError" ? "Stopped." : "The on-device model didn't answer: " + String((e && e.message) || e).slice(0, 120) };
    } finally { try { if (session && session.destroy) session.destroy(); } catch (_) { /* nothing to free */ } }
  }

  /** tell(world, registry, suggestion) -> the engine's reading of a suggestion, plus everything set aside. */
  function tell(world, registry, sug, opts = {}) {
    const r = E.fromSuggestion(world, sug, registry, opts);
    return { ...r, why: Array.isArray(sug.why) ? sug.why.slice(0, 14) : [], source: sug.source || opts.source || "paste" };
  }

  const PROVIDERS = [
    { id: "loom", name: "Offline storyteller", detail: "Built in. Same world and intent, same story." },
    { id: "device", name: "On-device model", detail: "A model your browser already runs locally, when it offers one." },
    { id: "paste", name: "Another AI", detail: "Copy a brief to any AI you choose and paste its answer back." },
  ];
  return { PROVIDERS, SCHEMA, loom, read, offers, prompt, parse, deviceStatus, device, tell, MAX_ANSWER };
});
