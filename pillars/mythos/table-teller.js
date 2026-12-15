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
  const GRUDGE = /\b(?:let (?:them|him|her) down|deceived (?:them|him|her))\b/i;
  const TRUSTED = /\bstood by (?:them|him|her)\b/i;
  /* amends: an apology that lands closes an old grudge; it is remembered too, and the newest memory between two people
     is the one that counts */
  const AMENDS = /\b(?:apologi[sz](?:es|e|ing)|makes?\s+amends|making\s+amends|says?\s+sorry|saying\s+sorry|asks?\s+(?:for\s+)?(?:\S+\s+)?forgiveness|begs?\s+(?:\S+\s+)?forgiveness)\b/i;
  const MENDED = /\bmade amends\b/i;
  /** How b stands toward a, by the newest of b's memories of a that carries a feeling: "grudge", "trust", "mended" or null. */
  function standing(world, b, a) {
    const held = b && a && E.memoriesOf ? E.memoriesOf(world, b.name).filter((m) => mentions(m, a.name)) : [];
    for (let i = held.length - 1; i >= 0; i--) {
      if (GRUDGE.test(held[i])) return { kind: "grudge", memory: held[i] };
      if (TRUSTED.test(held[i])) return { kind: "trust", memory: held[i] };
      if (MENDED.test(held[i])) return { kind: "mended", memory: held[i] };
    }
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
    const kind = kindOf(intent);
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
    const stand = standing(world, partner, actor);
    const grudge = stand && stand.kind === "grudge" ? stand.memory : null;
    const trust = stand && stand.kind === "trust" ? stand.memory : null;
    const mended = stand && stand.kind === "mended" ? stand.memory : null;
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
    return { mended, scarred, here, actor, item, carried, lying, itemHere: item && here && item.holder === here.id ? item : null, partner, bond, grudge, trust, stat, kind, goTo, costs, gains, toggles, memory, quest, statOf, pending: marks.pending ? (world.events || []).find((e) => e.id === marks.pending) : null };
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
    if (s.bond) parts.push(s.bond.value < 0 ? `${s.partner.name} keeps a careful distance.` : s.bond.value >= 3 ? `${s.partner.name} is right there with them.` : `${s.partner.name} watches to see how it goes.`);
    const success = [], failure = [];
    const consumes = s.carried && /\b(?:drink|drinks|eat|eats|burn|burns|throw|throws|spend|spends|use up|uses up|break|breaks)\b/i.test(intent);
    if (consumes) { effects.push(`use the ${s.carried.name}`); why.push(`${cap(intent.split(/\s+/).find((w) => /^(drink|eat|burn|throw|spend|use|break)/i.test(w)) || "using")} the ${s.carried.name} spends one.`); }
    const found = s.itemHere || (s.kind === "mind" && s.lying.length ? s.lying[rnd(s.lying.length)] : null);
    if (found) { success.push(`get the ${found.name}`); why.push(`The ${found.name} lies here, so success finds it and puts it in the pack.`); }
    const gain = found || s.toggles[0] ? null : s.gains.length ? s.gains[rnd(s.gains.length)] : null;
    const cost = s.costs.length ? s.costs[rnd(s.costs.length)] : null;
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
    /* an apology to someone who holds a grudge: if it lands, the grudge is closed; if not, nothing new is broken */
    const amends = !lie && s.partner && s.actor && s.grudge && AMENDS.test(intent);
    if (amends) {
      if (s.bond) success.push(`${s.actor.name} and ${s.partner.name} ${s.bond.label} +1`);
      why.push(`${s.partner.name} holds a grudge against ${a}. If the apology lands, it is put to rest${s.bond ? ` and their ${s.bond.label} rises by 1` : ""}; if not, nothing more is broken between them.`);
    } else if (!lie && s.bond) {
      success.push(`${s.actor.name} and ${s.partner.name} ${s.bond.label} +1`); failure.push(`${s.actor.name} and ${s.partner.name} ${s.bond.label} -1`);
      why.push(`${s.partner.name} is part of it, so their ${s.bond.label} with ${a} moves either way.`);
    }
    /* the people involved remember how it went, wherever they go next */
    if (amends) success.push(`${plainName(s.partner.name)} remembers: ${plainName(s.actor.name)} made amends${s.here ? ` at ${plainName(s.here.name)}` : ""}`);
    else if (!lie && s.partner && s.actor && (s.kind === "heart" || s.bond)) {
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
    const vs = 10 + rnd(5) - (s.carried ? 2 : 0) + (s.grudge ? 2 : s.trust ? -1 : 0) + (s.scarred ? 1 : 0);
    if (s.scarred) why.push(`${s.here.name} remembers what ${a} did here, so the bar is 1 higher.`);
    if (s.grudge) why.push(`${s.partner.name} remembers being let down by ${a}, so the bar is 2 higher.`);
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
      const st = standing(world, other, me);
      if (st && st.kind === "grudge") add(`Make amends with ${b}`, `${a} apologizes to ${b}`, "heart", `${b} remembers being let down.`);
      else if (r.value < 0) add(`Talk it out with ${b}`, `${a} talks with ${b}`, "heart", `Their ${r.label} is low.`);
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
    return out.slice(0, max);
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
      "- Let deeds have consequences that last: a lie or betrayal that works can come out later (\"in 3 turns: <person> remembers: <who> deceived them\"); harm done to a place can be remembered there (\"<place> remembers: <what happened>\"); rest can restore what is worn and spend a supply; a sincere apology to someone who holds a grudge can close it (\"<person> remembers: <who> made amends\"), and the newest memory between two people is the one that counts.",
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
    return { ...r, why: Array.isArray(sug.why) ? sug.why.slice(0, 8) : [], source: sug.source || opts.source || "paste" };
  }

  const PROVIDERS = [
    { id: "loom", name: "Offline storyteller", detail: "Built in. Same world and intent, same story." },
    { id: "device", name: "On-device model", detail: "A model your browser already runs locally, when it offers one." },
    { id: "paste", name: "Another AI", detail: "Copy a brief to any AI you choose and paste its answer back." },
  ];
  return { PROVIDERS, SCHEMA, loom, read, offers, prompt, parse, deviceStatus, device, tell, MAX_ANSWER };
});
