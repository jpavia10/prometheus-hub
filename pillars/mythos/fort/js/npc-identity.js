/* Section 12 — NPC Identity Library Foundation, Schema v2 Validator & Lazy Portrait Resolver.
   - Durable schema (v2) for the 500-identity x 5-age-stage (2,500-portrait) library.
   - 5 canonical age stages: child (0-12), teenager (13-17), young_adult (18-30), adult (31-54), old_age (55-120).
   - Framing ruling (Sebastian recommendation, Joseph delegated 2026-12-31): borderless_square_crop (512x512 WebP).
   - Mixed-peoples refugees fleeing a regime; every bio, trait, name, and promptAnchor passes:
       * Section 7 binding guardrails (zero ethnic/religious targeting or caricature tropes)
       * Expanded IP blocklist (Tolkien / Silmarillion / Hobbit / D&D PHB tokens)
       * Name / gender / voice-pitch alignment validation
       * Honest .webp assetPath & assetMeta validation (strict dims/size/sha256/cropBox on rendered/approved slots)
       * Child/teen modest & age-appropriate prompt rules (no adult trades on child anchors)
       * Species-proportion silhouette cues per identity
       * Tombstone / never-reuse ID enforcement
   - Supports lazy per-batch loading (ensureBatchLoaded / resolvePortraitLazy) alongside Argus-compatible
     slot resolution without modifying any of the 512 existing Argus plates. */

import { validateRegimeText } from "./oppressor-regime.js";

export const NPC_IDENTITY_SCHEMA_VERSION = 2;

export const NPC_AGE_STAGES = Object.freeze([
  Object.freeze({ id: "child", label: "Child", minAge: 0, maxAge: 12, ageRange: "0-12" }),
  Object.freeze({ id: "teenager", label: "Teenager", minAge: 13, maxAge: 17, ageRange: "13-17" }),
  Object.freeze({ id: "young_adult", label: "Young Adult", minAge: 18, maxAge: 30, ageRange: "18-30" }),
  Object.freeze({ id: "adult", label: "Adult", minAge: 31, maxAge: 54, ageRange: "31-54" }),
  Object.freeze({ id: "old_age", label: "Old Age", minAge: 55, maxAge: 120, ageRange: "55-120" }),
]);

export const NPC_STAGE_IDS = Object.freeze(NPC_AGE_STAGES.map((s) => s.id));
export const NPC_STAGE_BY_ID = Object.freeze(Object.fromEntries(NPC_AGE_STAGES.map((s) => [s.id, s])));

export const CORE_PEOPLE_GROUPS = Object.freeze(["human", "dwarf", "elf", "halfling"]);
export const MAGICAL_PEOPLE_GROUPS = Object.freeze([
  "aetherborn",
  "duskkin",
  "tidekin",
  "cinderkin",
  "tuskkin",
  "ashkin",
]);
export const NPC_PEOPLE_GROUPS = Object.freeze([...CORE_PEOPLE_GROUPS, ...MAGICAL_PEOPLE_GROUPS]);

export const PORTRAIT_BUDGET = Object.freeze({
  format: "webp",
  widthPx: 512,
  heightPx: 512,
  framingRule: "borderless_square_crop",
  framingRuling: "borderless_square_crop (Sebastian recommendation, Joseph delegated 2026-12-31)",
  targetMaxBytesPerPortrait: 45000,
  totalPortraitSlots: 2500,
  maxTotalBytes: 2500 * 45000,
});

/* Expanded blocklist of third-party fantasy IP tokens (Tolkien, Silmarillion, Hobbit, D&D PHB) */
export const IP_BLOCKLIST_TOKENS = Object.freeze([
  "gimli", "thranduil", "oakenshield", "goodbody", "underhill", "legolas", "aragorn", "gandalf",
  "frodo", "bilbo", "samwise", "pippin", "merry", "boromir", "faramir", "elrond", "galadriel",
  "arwen", "eowyn", "theoden", "saruman", "sauron", "gollum", "thorin", "balin", "dwalin",
  "fili", "kili", "ori", "nori", "dori", "oin", "gloin", "bifur", "bofur", "bombur", "nain",
  "dain", "thrain", "thror", "durin", "baggins", "took", "brandybuck", "gamgee", "proudfoot",
  "sackville", "rivendell", "moria", "gondor", "rohan", "shire", "mordor", "lothlorien",
  "mirkwood", "erebor", "isengard", "fangorn", "strider", "stormcrow", "ironfoot", "greenleaf",
  "evenstar", "haldir", "celeborn", "celebrimbor", "feanor", "smaug", "radagast", "treebeard",
  /* Silmarillion & Legendarium names */
  "beren", "luthien", "daeron", "earendil", "elenwe", "finduilas", "fingon", "fingolfin",
  "finrod", "gwindor", "idril", "indis", "maedhros", "miriel", "nienna", "nimrodel", "orodreth",
  "orophin", "silmarien", "tauriel", "vaire", "varda", "yavanna", "turgon", "glorfindel",
  "cirdan", "thingol", "melian", "beleg", "mablung", "gildor", "elwing", "tuor", "hurin",
  "turin", "ecthelion", "denethor", "eomer", "grima", "bree", "elrohir", "elladan",
  /* D&D PHB halfling/fantasy preset names */
  "tealeaf", "goodbarrel", "greenbottle", "thorngage", "brushgather", "hilltopple", "leagallow",
  "tosscobble", "underbough", "lidda", "merric", "wellby", "alton", "corrin", "lyle", "eldon",
  "osborn", "cade", "garret",
  /* World of Warcraft race, character, and place IP tokens (inspiration only, zero copied IP) */
  "draenei", "tauren", "nightborne", "worgen", "pandaren", "vulpera", "dracthyr", "zandalari",
  "kaldorei", "sindorei", "shaldorei", "rendorei", "azeroth", "kalimdor", "stormwind", "orgrimmar",
  "darnassus", "ironforge", "undercity", "quelthalas", "dalaran", "lordaeron", "northrend", "outland",
  "thrall", "sylvanas", "illidan", "arthas", "jaina", "malfurion", "tyrande", "eredar", "forsaken",
  "gnoll", "murloc", "naga", "orc", "troll", "mechagnome", "kultiran", "bloodelf", "nightelf", "voidelf",
]);

export const IP_BLOCKLIST_RE = new RegExp("\\b(" + IP_BLOCKLIST_TOKENS.join("|") + ")\\b", "i");

export const MALE_VOICE_PITCHES = Object.freeze(["deep bass", "warm baritone", "steady baritone", "soft tenor", "medium-low", "medium"]);
export const FEMALE_VOICE_PITCHES = Object.freeze(["warm contralto", "clear alto", "steady alto", "bright mezzo", "clear soprano", "medium-high", "medium"]);
const MALE_ONLY_PITCH_RE = /\b(bass|baritone|tenor)\b/i;
const FEMALE_ONLY_PITCH_RE = /\b(alto|contralto|mezzo|soprano)\b/i;

/* Known gendered first-name checks to catch accidental male/female tagging regressions */
const KNOWN_FEMALE_FIRST = new Set([
  "maren", "seraia", "katarina", "elowen", "clara", "miriam", "helena", "sabine", "zofia",
  "leila", "hana", "britta", "ulrike", "nora", "beatrix", "farah", "zainab", "salma", "flora",
  "thea", "ilona", "tove", "astrid", "freya", "ingrid", "signe", "brynja", "dagny", "helga",
  "seren", "niamh", "tamsin", "ariadne", "orlaith", "sera", "carys", "cora", "posy", "bess",
  "mabel", "nell", "hattie", "clover", "tilly", "orla", "greta", "elsa", "anna", "marta",
  "agnes", "edith", "alice", "emma", "rosa", "linnea", "sylvie", "nadia", "amina", "yasmin",
  "soraya", "esther", "ruth", "hannah", "judith", "martha", "lydia", "evelyn", "isolde", "fiona",
  "maeve", "brigid", "rachel", "naomi", "claire", "celine", "margot", "elena", "vera", "katja",
  "anja", "petra", "monika", "lena", "frieda", "heidi", "lotte", "beatrice", "daria", "dina",
  "euphemia", "faye", "frida", "hanna", "hilda", "jillian", "johanna", "klara", "lavinia",
  "merla", "nedda", "olga", "pippa", "poppy", "ragna", "rosie", "rumina", "runa", "seraphina",
  "sylvi", "una", "ursa", "verna", "vespera", "wanda", "yael", "zinnia", "callie", "daisy",
]);

const KNOWN_MALE_FIRST = new Set([
  "alden", "theron", "bramwell", "dorian", "gareth", "hugh", "oswald", "edmund", "walter",
  "conrad", "lukas", "nikolai", "tariq", "farid", "mateo", "tomas", "gerhard", "anselm",
  "martin", "gideon", "alaric", "stefan", "branok", "torvald", "harald", "bram", "krag",
  "orin", "sigurd", "halvar", "rurik", "hakon", "soren", "viggo", "caelen", "sylvar", "aelric",
  "thalor", "vaelen", "ronan", "faelan", "kael", "evander", "milo", "perrin", "toby", "giles",
  "ned", "willem", "otis", "barnaby", "ivar", "bjorn", "leif", "erik", "henrik", "pieter",
  "jan", "hans", "karl", "franz", "otto", "wilhelm", "heinrich", "dietrich", "bernhard",
  "kaspar", "jakob", "matthias", "sebastian", "jonas", "david", "samuel", "isaac", "hassan",
  "omar", "karim", "rashid", "samir", "amir", "yusuf", "ibrahim", "marco", "luca", "paolo",
  "giovanni", "lorenzo", "carlos", "diego", "pablo", "miguel", "javier", "andres", "cedric",
  "clement", "elias", "finnan", "galen", "garrick", "idris", "ike", "ingvar", "jacek",
  "matteo", "pavel", "radek", "rami", "tobias", "tomasz", "torin", "umar", "viktor",
]);

const SPECIES_CUE_RE = Object.freeze({
  human: /\bhuman\b/i,
  dwarf: /\b(dwarf|dwarven)\b.*\b(broad|sturdy|compact|stature|stocky)\b|\b(broad|sturdy|compact|stocky)\b.*\b(dwarf|dwarven)\b/i,
  elf: /\b(elf|elven)\b.*\b(pointed ears|slender|high cheekbones)\b|\b(pointed ears|slender)\b.*\b(elf|elven)\b/i,
  halfling: /\bhalfling\b.*\b(compact|small stature|rounded|proportions)\b|\b(compact|small stature)\b.*\bhalfling\b/i,
  aetherborn: /\baetherborn\b.*\b(translucent|opalescent|luminous|starlight|pearlescent)\b|\b(translucent|opalescent|luminous|starlight|pearlescent)\b.*\baetherborn\b/i,
  duskkin: /\bduskkin\b.*\b(indigo|violet|cobalt|slate-blue|swept-back ears|tapered ears)\b|\b(indigo|violet|cobalt|slate-blue|swept-back ears|tapered ears)\b.*\bduskkin\b/i,
  tidekin: /\btidekin\b.*\b(teal|cerulean|sea-green|seafoam|ear-fins|webbed|gill)\b|\b(teal|cerulean|sea-green|seafoam|ear-fins|webbed|gill)\b.*\btidekin\b/i,
  cinderkin: /\bcinderkin\b.*\b(crimson|terracotta|ember-red|cinnabar|horns|horned)\b|\b(crimson|terracotta|ember-red|cinnabar|horns|horned)\b.*\bcinderkin\b/i,
  tuskkin: /\btuskkin\b.*\b(moss-green|sage-olive|emerald|olive-green|tusks|tusked)\b|\b(moss-green|sage-olive|emerald|olive-green|tusks|tusked)\b.*\btuskkin\b/i,
  ashkin: /\bashkin\b.*\b(ash-grey|granite-slate|obsidian|charcoal-stone|mineral|crests|brow ridges)\b|\b(ash-grey|granite-slate|obsidian|charcoal-stone|mineral|crests|brow ridges)\b.*\bashkin\b/i,
});

const IMMODEST_MINOR_RE = /\b(seductive|sensual|cleavage|revealing|bikini|lingerie|nude|shirtless|provocative|sultry)\b/i;
const SHA256_RE = /^[0-9a-f]{64}$/;

/* Rendered identities (Batches 001-007) available for persistent assignment to
   living villagers, split by the manifest gender so a person's portrait matches
   who they are. Neon extends this pool as later batches render; assignment must
   never reuse an identity held by another living person until the pool is spent. */
export const RENDERED_NPC_POOL = Object.freeze({
  male: Object.freeze([1,3,5,7,9,11,13,15,17,20,22,26,27,31,33,37,38,40,42,44,45,47,48,50,51,53,56,60,61,66,67,68,76,77,78,79,81,83,85,86,88,93,95,97,98,99,100,101,102,106,111,113,114,115,121,122,125,126,128,130,132,133,134,135,138,140,143,145,146,147,149,150,153,154,156,157,160,161,164,166,169,170,174,175,179,182,185,186,188,189,190,191,193,194,198,199,200,201,204,205,207,208,210,212,213,214,215,216,219,220,221,222,223,224,226,228,229,232,233,234,237,238,239,241,242,246,247,253,254,255,258,260,265,266,267,269,271,272,273,274,276,277,278,280]),
  female: Object.freeze([2,4,6,8,10,12,14,16,18,19,21,23,24,25,28,29,30,32,34,35,36,39,41,43,46,49,52,54,55,57,58,59,62,63,64,65,69,70,71,72,73,74,75,80,82,84,87,89,90,91,92,94,96,103,104,105,107,108,109,110,112,116,117,118,119,120,123,124,127,129,131,136,137,139,141,142,144,148,151,152,155,158,159,162,163,165,167,168,171,172,173,176,177,178,180,181,183,184,187,192,195,196,197,202,203,206,209,211,217,218,225,227,230,231,235,236,240,243,244,245,248,249,250,251,252,256,257,259,261,262,263,264,268,270,275,279]),
});
export const npcIdOf = (n) => `npc_${String(n).padStart(4, "0")}`;
/* Pick a rendered identity for a new person: deterministic from their town id,
   gender-matched, skipping identities already held by the living. */
export function assignNpcIdentity(personId, female, taken = new Set()) {
  const pool = female ? RENDERED_NPC_POOL.female : RENDERED_NPC_POOL.male;
  let start = Math.abs((personId * 2654435761) >>> 0) % pool.length;
  for (let k = 0; k < pool.length; k++) { const n = pool[(start + k) % pool.length]; if (!taken.has(n)) return n; }
  return pool[start]; /* pool spent: reuse is honest last resort, Neon renders more */
}
/* Age-aware biography: the same identity read at the age they entered town and
   the age they are now. A one-year-old has no trade, skills or history of their
   own; a fifteen-year-old who arrived at one grew up here, while one who arrived
   at fifteen brings a childhood from elsewhere. Life events recorded in town
   (birth, arrival, marriage, work, loss) are appended as they accumulate. */
export function ageAwareBio(rec, age, entryAge = age, lifeEvents = []) {
  if (!rec) return "";
  const a = Math.max(0, Math.floor(age)), ea = Math.max(0, Math.floor(entryAge));
  const first = String(rec.name || "").split(" ")[0];
  const fam = rec.family ? String(rec.family) : "";
  const skills = Array.isArray(rec.skills) ? rec.skills.slice(0, 3).join(", ") : "";
  const grewHere = ea < 13 && a >= 13;
  let text;
  if (a < 4) text = `${first} is ${a < 1 ? "not yet one" : a} and knows the town by its sounds and faces. ${fam ? `Family: ${fam}. ` : ""}No trade or skills yet — everything is still ahead.`;
  else if (a < 13) text = `${first}, ${a}, is a child of ${rec.originRegion}. ${grewHere || ea < a ? "Growing up in this town, " : ""}${fam ? `family: ${fam}. ` : ""}Old enough for chores and errands, too young for a trade.`;
  else if (a < 18) text = `${first}, ${a}, ${grewHere ? "grew up here after arriving as a small child" : `came to town at ${ea} with a childhood already lived in ${rec.originRegion}`}. Apprenticing toward ${rec.tradeArchetype}${skills ? `; early skills: ${skills}` : ""}. ${rec.shortBio || ""}`;
  else if (a < 55) text = `${rec.shortBio || `${first} of ${rec.originRegion}.`} ${ea < a ? `Came to town at ${ea}; now ${a}. ` : ""}Trade: ${rec.tradeArchetype}${skills ? `; skills: ${skills}` : ""}.${fam ? ` Family: ${fam}.` : ""}${rec.desires ? ` Wants: ${Array.isArray(rec.desires) ? rec.desires[0] : rec.desires}.` : ""}`;
  else text = `${first}, ${a}, has lived ${ea < a ? `in this town since age ${ea}` : "a long life"}${rec.originRegion ? `, out of ${rec.originRegion}` : ""}. ${rec.shortBio || ""} A lifetime of ${rec.tradeArchetype} behind them${skills ? ` (${skills})` : ""}; now an elder whose memory is part of the town.`;
  const ev = (lifeEvents || []).filter(Boolean).slice(-4);
  if (ev.length) text += ` In this town: ${ev.join("; ")}.`;
  return text.replace(/\s+/g, " ").trim();
}

/* Map a villager's numeric age in years to one of the 5 canonical portrait stages */
export function resolveAgeStage(ageYears) {
  const age = Math.max(0, Number(ageYears) || 0);
  for (const stage of NPC_AGE_STAGES) {
    if (age >= stage.minAge && age <= stage.maxAge) return stage.id;
  }
  return "old_age";
}

/* Validate a single NPC identity record + all 5 age-stage portrait slots (Schema v2) */
export function validateNpcIdentity(record, { tombstones = null } = {}) {
  const errors = [];
  if (!record || typeof record !== "object") {
    return { ok: false, errors: ["Record must be an object."], borderlineWarnings: [] };
  }
  if (!/^npc_\d{4}$/.test(String(record.id || ""))) {
    errors.push(`Invalid NPC id "${record.id}" (expected npc_XXXX).`);
  }
  if (tombstones && tombstones.has(record.id)) {
    errors.push(`NPC id "${record.id}" is tombstoned and must never be reused.`);
  }
  if (!record.name || typeof record.name !== "string") {
    errors.push(`NPC "${record.id}" missing name.`);
  }
  if (!record.peopleGroup || !record.originRegion || !record.tradeArchetype) {
    errors.push(`NPC "${record.id}" missing peopleGroup, originRegion, or tradeArchetype.`);
  } else if (!NPC_PEOPLE_GROUPS.includes(record.peopleGroup)) {
    errors.push(`NPC "${record.id}" has unrecognized peopleGroup "${record.peopleGroup}".`);
  }

  /* Schema v2 required structured metadata + real name/gender/voice-pitch alignment */
  if (record.gender !== "male" && record.gender !== "female") {
    errors.push(`NPC "${record.id}" invalid gender "${record.gender}" (expected "male" or "female").`);
  } else if (record.name) {
    const first = String(record.name).trim().split(/\s+/)[0].toLowerCase();
    if (record.gender === "male" && KNOWN_FEMALE_FIRST.has(first)) {
      errors.push(`NPC "${record.id}" name/gender mismatch: female first name "${first}" tagged as male.`);
    } else if (record.gender === "female" && KNOWN_MALE_FIRST.has(first)) {
      errors.push(`NPC "${record.id}" name/gender mismatch: male first name "${first}" tagged as female.`);
    }
  }
  if (!record.role || typeof record.role !== "string") errors.push(`NPC "${record.id}" missing role.`);
  if (!record.family || typeof record.family !== "object" || !record.family.householdRole) {
    errors.push(`NPC "${record.id}" missing family metadata.`);
  }
  if (!Array.isArray(record.skills) || record.skills.length === 0) errors.push(`NPC "${record.id}" missing skills.`);
  if (!Array.isArray(record.fears) || record.fears.length === 0) errors.push(`NPC "${record.id}" missing fears.`);
  if (!Array.isArray(record.desires) || record.desires.length === 0) errors.push(`NPC "${record.id}" missing desires.`);
  if (!Array.isArray(record.relationships)) errors.push(`NPC "${record.id}" missing relationships array.`);
  if (!record.voice || typeof record.voice !== "object" || !record.voice.pitch) {
    errors.push(`NPC "${record.id}" missing reserved voice metadata.`);
  } else {
    const pitch = String(record.voice.pitch);
    if (record.gender === "female" && MALE_ONLY_PITCH_RE.test(pitch)) {
      errors.push(`NPC "${record.id}" gender/voice-pitch mismatch: female tagged with "${pitch}".`);
    } else if (record.gender === "male" && FEMALE_ONLY_PITCH_RE.test(pitch)) {
      errors.push(`NPC "${record.id}" gender/voice-pitch mismatch: male tagged with "${pitch}".`);
    }
  }

  const app = record.appearance;
  if (!app || typeof app !== "object" || !app.heightCm || !app.build || !app.hair || !app.eyes || !app.skin || !app.marks) {
    errors.push(`NPC "${record.id}" missing structured appearance fields (heightCm/build/hair/eyes/skin/marks).`);
  }
  if (!record.clothing || !record.background) {
    errors.push(`NPC "${record.id}" missing clothing or background descriptors.`);
  }
  if (record.neverReuseId !== true) {
    errors.push(`NPC "${record.id}" must enforce neverReuseId: true.`);
  }

  if (Array.isArray(record.distinctiveTraits) && new Set(record.distinctiveTraits).size !== record.distinctiveTraits.length) {
    errors.push(`NPC "${record.id}" has duplicate distinctiveTraits.`);
  }

  /* Expanded IP blocklist check on core identity text */
  const coreText = [record.name, record.originRegion, record.shortBio, ...(record.distinctiveTraits || [])]
    .filter(Boolean)
    .join(" ");
  const coreIp = coreText.match(IP_BLOCKLIST_RE);
  if (coreIp) {
    errors.push(`NPC "${record.id}" contains prohibited IP token "${coreIp[0]}".`);
  }

  /* Section 7 binding guardrail check on bio + distinctive traits */
  const guard = validateRegimeText(coreText, {
    id: record.id || "npc_unknown",
    targetScope: "ruler_and_regime",
  });
  if (!guard.ok) {
    for (const v of guard.violations) errors.push(v.message);
  }
  const borderlineWarnings = [...guard.borderlineWarnings];

  /* Validate all 5 stage slots including .webp path, honest assetMeta, and promptAnchor audit */
  if (!record.stages || typeof record.stages !== "object") {
    errors.push(`NPC "${record.id}" missing stages map.`);
  } else {
    const speciesRe = SPECIES_CUE_RE[record.peopleGroup];
    const tradeRe = record.tradeArchetype
      ? new RegExp(`\\b${record.peopleGroup}\\s+${record.tradeArchetype.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i")
      : null;

    for (const stageId of NPC_STAGE_IDS) {
      const slot = record.stages[stageId];
      const canonical = NPC_STAGE_BY_ID[stageId];
      if (!slot) {
        errors.push(`NPC "${record.id}" missing age stage "${stageId}".`);
        continue;
      }
      if (!slot.assetPath || !slot.promptAnchor) {
        errors.push(`NPC "${record.id}" stage "${stageId}" missing assetPath or promptAnchor.`);
        continue;
      }
      if (!String(slot.assetPath).endsWith(".webp")) {
        errors.push(`NPC "${record.id}" stage "${stageId}" assetPath "${slot.assetPath}" must use .webp format.`);
      }
      if (slot.ageRange !== canonical.ageRange) {
        errors.push(`NPC "${record.id}" stage "${stageId}" ageRange "${slot.ageRange}" conflicts with canonical "${canonical.ageRange}".`);
      }
      if (slot.framingRule !== PORTRAIT_BUDGET.framingRule) {
        errors.push(`NPC "${record.id}" stage "${stageId}" framingRule must be "${PORTRAIT_BUDGET.framingRule}".`);
      }

      /* Honest assetMeta validation */
      const meta = slot.assetMeta;
      if (!meta || typeof meta !== "object" || !meta.qaStatus || !meta.provenance) {
        errors.push(`NPC "${record.id}" stage "${stageId}" missing assetMeta (format/targetMaxBytes/qaStatus/provenance).`);
      } else {
        if (meta.format !== PORTRAIT_BUDGET.format) {
          errors.push(`NPC "${record.id}" stage "${stageId}" assetMeta.format "${meta.format}" must be "${PORTRAIT_BUDGET.format}".`);
        }
        if (!Number.isInteger(meta.targetMaxBytes) || meta.targetMaxBytes <= 0 || meta.targetMaxBytes > PORTRAIT_BUDGET.targetMaxBytesPerPortrait) {
          errors.push(`NPC "${record.id}" stage "${stageId}" assetMeta.targetMaxBytes out of budget.`);
        }
        const isRendered = slot.renderStatus === "rendered" || slot.renderStatus === "approved" || meta.qaStatus === "passed";
        if (isRendered) {
          if (meta.widthPx !== PORTRAIT_BUDGET.widthPx || meta.heightPx !== PORTRAIT_BUDGET.heightPx) {
            errors.push(`NPC "${record.id}" stage "${stageId}" rendered assetMeta dimensions must be ${PORTRAIT_BUDGET.widthPx}x${PORTRAIT_BUDGET.heightPx}.`);
          }
          if (!Number.isInteger(meta.fileSizeBytes) || meta.fileSizeBytes <= 0 || meta.fileSizeBytes > meta.targetMaxBytes) {
            errors.push(`NPC "${record.id}" stage "${stageId}" rendered assetMeta.fileSizeBytes missing or exceeds budget.`);
          }
          if (!SHA256_RE.test(String(meta.sha256 || ""))) {
            errors.push(`NPC "${record.id}" stage "${stageId}" rendered assetMeta.sha256 must be a valid 64-char hex digest.`);
          }
          if (!Array.isArray(meta.cropBox) || meta.cropBox.length !== 4 || meta.cropBox[2] <= 0 || meta.cropBox[3] <= 0) {
            errors.push(`NPC "${record.id}" stage "${stageId}" rendered assetMeta.cropBox must be [x,y,w,h] with w,h>0.`);
          }
        }
      }

      /* Audit every promptAnchor for IP tokens, Section 7 guardrails, species proportions, and child/teen rules */
      const anchor = String(slot.promptAnchor);
      const anchorIp = anchor.match(IP_BLOCKLIST_RE);
      if (anchorIp) {
        errors.push(`NPC "${record.id}" stage "${stageId}" promptAnchor contains prohibited IP token "${anchorIp[0]}".`);
      }
      const anchorGuard = validateRegimeText(anchor, {
        id: `${record.id}_${stageId}`,
        targetScope: "ruler_and_regime",
      });
      if (!anchorGuard.ok) {
        for (const v of anchorGuard.violations) errors.push(v.message);
      }
      if (speciesRe && !speciesRe.test(anchor)) {
        errors.push(`NPC "${record.id}" stage "${stageId}" promptAnchor missing species-proportion cues for "${record.peopleGroup}".`);
      }
      if (stageId === "child" || stageId === "teenager") {
        if (!/\bmodest\b/i.test(anchor)) {
          errors.push(`NPC "${record.id}" stage "${stageId}" promptAnchor missing explicit modest attire guardrail.`);
        }
        if (IMMODEST_MINOR_RE.test(anchor)) {
          errors.push(`NPC "${record.id}" stage "${stageId}" promptAnchor contains disallowed minor descriptor.`);
        }
        if (stageId === "child" && tradeRe && tradeRe.test(anchor)) {
          errors.push(`NPC "${record.id}" child promptAnchor applies adult trade title directly to child.`);
        }
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    borderlineWarnings,
  };
}

export class NpcIdentityRegistry {
  constructor(manifest = null) {
    this.identities = new Map();
    this.batches = [];
    this.loadedBatchIds = new Set();
    this.tombstones = new Set();
    this.index = null;
    this.batchFetcher = null;
    if (manifest) this.loadManifest(manifest);
  }

  registerTombstones(ids = []) {
    for (const id of ids) {
      if (id) this.tombstones.add(String(id));
    }
  }

  /* Register lightweight library index + async fetcher for lazy per-batch loading */
  loadIndex(indexData, fetcher = null) {
    if (!indexData || !Array.isArray(indexData.batches)) {
      throw new Error("Invalid NPC library index: missing batches array.");
    }
    this.index = indexData;
    this.batchFetcher = fetcher;
    if (Array.isArray(indexData.tombstones)) {
      this.registerTombstones(indexData.tombstones);
    }
    return indexData.batches.length;
  }

  /* Determine which batch contains a given npc_XXXX ID without loading all 13 manifests */
  batchIdForNpc(npcId) {
    const m = /^npc_(\d{4})$/.exec(String(npcId || ""));
    if (!m) return null;
    const num = Number(m[1]);
    if (this.index && Array.isArray(this.index.batches)) {
      for (const b of this.index.batches) {
        const range = Array.isArray(b.idRange) ? b.idRange : null;
        if (range && range.length === 2) {
          const lo = Number(String(range[0]).replace("npc_", ""));
          const hi = Number(String(range[1]).replace("npc_", ""));
          if (num >= lo && num <= hi) return b.batchId;
        }
      }
    }
    const batchNum = Math.ceil(num / 40);
    return `batch-${String(batchNum).padStart(3, "0")}`;
  }

  async ensureBatchLoaded(batchId) {
    if (!batchId) return false;
    if (this.loadedBatchIds.has(batchId)) return true;
    if (!this.index || typeof this.batchFetcher !== "function") return false;
    const entry = this.index.batches.find((b) => b.batchId === batchId);
    if (!entry) return false;
    const manifest = await this.batchFetcher(entry.manifestFile, entry);
    if (!manifest) return false;
    this.loadManifest(manifest);
    return true;
  }

  async resolvePortraitLazy(npcOrId, ageYears = 25) {
    const id = typeof npcOrId === "string" ? npcOrId : npcOrId?.identityId || npcOrId?.id;
    if (id && !this.identities.has(id) && this.index && this.batchFetcher) {
      const batchId = this.batchIdForNpc(id);
      if (batchId) await this.ensureBatchLoaded(batchId);
    }
    return this.resolvePortrait(npcOrId, ageYears);
  }

  loadManifest(manifest) {
    if (!manifest || !Array.isArray(manifest.identities)) {
      throw new Error("Invalid NPC manifest: missing identities array.");
    }
    if (Array.isArray(manifest.tombstones)) {
      this.registerTombstones(manifest.tombstones);
    }
    const batchId = manifest.batchId || "unknown";
    if (this.loadedBatchIds.has(batchId)) return this.identities.size;

    for (const rec of manifest.identities) {
      if (this.tombstones.has(rec.id)) {
        throw new Error(`Tombstoned NPC identity id cannot be loaded or reused: ${rec.id}`);
      }
      if (this.identities.has(rec.id)) {
        throw new Error(`Duplicate NPC identity id: ${rec.id}`);
      }
    }
    this.batches.push({
      batchId,
      styleBibleVersion: manifest.styleBibleVersion || "2.0",
      count: manifest.identities.length,
    });
    this.loadedBatchIds.add(batchId);
    for (const rec of manifest.identities) {
      this.identities.set(rec.id, rec);
    }
    return this.identities.size;
  }

  loadAllBatches(manifests = []) {
    for (const m of manifests) this.loadManifest(m);
    return this.identities.size;
  }

  get(id) {
    return this.identities.get(id) || null;
  }

  list({ peopleGroup = null, tradeArchetype = null } = {}) {
    return [...this.identities.values()].filter(
      (r) =>
        (!peopleGroup || r.peopleGroup === peopleGroup) &&
        (!tradeArchetype || r.tradeArchetype === tradeArchetype)
    );
  }

  /* Deterministic lookup for a villager / building-panel slot */
  resolvePortrait(npcOrId, ageYears = 25) {
    const id = typeof npcOrId === "string" ? npcOrId : npcOrId?.identityId || npcOrId?.id;
    const rec = this.identities.get(id);
    const stageId = resolveAgeStage(ageYears);
    if (!rec) {
      return {
        found: false,
        identityId: id || null,
        stageId,
        assetPath: null,
        renderStatus: "unassigned",
        fallbackLabel: typeof npcOrId === "object" && npcOrId?.name ? npcOrId.name : "Settler",
      };
    }
    const slot = rec.stages[stageId] || rec.stages.adult;
    return {
      found: true,
      identityId: rec.id,
      name: rec.name,
      peopleGroup: rec.peopleGroup,
      tradeArchetype: rec.tradeArchetype,
      stageId,
      assetPath: slot.assetPath,
      renderStatus: slot.renderStatus || "queued",
      promptAnchor: slot.promptAnchor,
      framingRule: slot.framingRule || PORTRAIT_BUDGET.framingRule,
      fallbackLabel: rec.name,
    };
  }

  /* Audit full registry for Schema v2 completeness, unique paths/names/bios, mixed peoples, IP blocklist & Section 7 compliance */
  audit() {
    const errors = [];
    const borderlineWarnings = [];
    const seenPaths = new Set();
    const seenNames = new Set();
    const seenBios = new Set();
    const peopleCounts = {};
    const regionsByPeople = {};
    let totalSlots = 0;

    for (const rec of this.identities.values()) {
      const check = validateNpcIdentity(rec, { tombstones: this.tombstones });
      errors.push(...check.errors);
      borderlineWarnings.push(...check.borderlineWarnings);

      if (seenNames.has(rec.name)) {
        errors.push(`Duplicate NPC name: "${rec.name}".`);
      }
      seenNames.add(rec.name);

      if (rec.shortBio) {
        if (seenBios.has(rec.shortBio)) {
          errors.push(`Duplicate NPC shortBio on "${rec.id}".`);
        }
        seenBios.add(rec.shortBio);
      }

      peopleCounts[rec.peopleGroup] = (peopleCounts[rec.peopleGroup] || 0) + 1;
      if (!regionsByPeople[rec.peopleGroup]) regionsByPeople[rec.peopleGroup] = new Set();
      regionsByPeople[rec.peopleGroup].add(rec.originRegion);

      for (const stageId of NPC_STAGE_IDS) {
        const slot = rec.stages?.[stageId];
        if (!slot) continue;
        totalSlots++;
        if (seenPaths.has(slot.assetPath)) {
          errors.push(`Duplicate portrait assetPath: "${slot.assetPath}".`);
        }
        seenPaths.add(slot.assetPath);
      }
    }

    return {
      ok: errors.length === 0,
      identityCount: this.identities.size,
      totalSlots,
      expectedSlots: this.identities.size * NPC_STAGE_IDS.length,
      uniqueBios: seenBios.size,
      peopleCounts,
      regionDiversityByPeople: Object.fromEntries(
        Object.entries(regionsByPeople).map(([k, v]) => [k, v.size])
      ),
      errors,
      borderlineWarnings,
    };
  }
}

/* Safe HTML snippet for building/villager cards replacing 3-color placeholders */
export function renderNpcPortraitSlotHTML(resolved) {
  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  if (!resolved || !resolved.found) {
    return `<div class="npc-portrait-slot npc-portrait-fallback" data-stage="${esc(resolved?.stageId || "adult")}"><span>${esc(resolved?.fallbackLabel || "Settler")}</span></div>`;
  }
  const ready = resolved.renderStatus === "approved" || resolved.renderStatus === "rendered";
  return (
    `<figure class="npc-portrait-slot" data-npc-id="${esc(resolved.identityId)}" data-stage="${esc(resolved.stageId)}" data-status="${esc(resolved.renderStatus)}">` +
    (ready
      ? `<img data-portrait-path="${esc(resolved.assetPath)}" alt="${esc(resolved.name)} (${esc(resolved.stageId)})" loading="lazy" />`
      : `<div class="npc-portrait-pending" aria-label="${esc(resolved.name)} portrait pending"><span>${esc(resolved.name.slice(0, 2).toUpperCase())}</span></div>`) +
    `<figcaption>${esc(resolved.name)}</figcaption>` +
    `</figure>`
  );
}

/* Portraits ship as base64 text (.webp.b64) because the GitHub connector
   push route is UTF-8 text only; decode to a blob URL at runtime.
   assetMeta sha256/size describe the decoded WebP bytes. */
const portraitUrlCache = new Map();
export async function hydrateNpcPortraits(root = typeof document !== "undefined" ? document : null) {
  if (!root || typeof fetch !== "function") return 0;
  let done = 0;
  for (const img of root.querySelectorAll("img[data-portrait-path]")) {
    const assetPath = img.getAttribute("data-portrait-path");
    try {
      if (!portraitUrlCache.has(assetPath)) {
        const rel = assetPath.replace(/^pillars\/mythos\/fort\//, "") + ".b64";
        const res = await fetch(new URL(rel, typeof location !== "undefined" ? location.href : "./").href);
        if (!res.ok) continue;
        const b64 = (await res.text()).trim();
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        portraitUrlCache.set(assetPath, URL.createObjectURL(new Blob([bytes], { type: "image/webp" })));
      }
      img.src = portraitUrlCache.get(assetPath);
      done++;
    } catch { /* leave placeholder; portrait pending visually */ }
  }
  return done;
}
