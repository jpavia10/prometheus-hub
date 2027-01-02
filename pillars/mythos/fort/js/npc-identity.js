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

/* Rendered identities (Batches 001-013, npc_0001-npc_0500 = 2,500 portraits)
   available for persistent assignment to living villagers, split by manifest
   gender so a person's portrait matches who they are. Assignment skips all
   identities held by living people (zero living duplicates), prefers species/
   family/trade matches, and on pool exhaustion reuses only from the dead
   (oldest grave first) — never stealing an identity from a living person. */
export const MAX_LIFE_EVENTS = 16;

export const RENDERED_NPC_POOL = Object.freeze({
  male: Object.freeze([1,3,5,7,9,11,13,15,17,20,22,26,27,31,33,37,38,40,42,44,45,47,48,50,51,53,56,60,61,66,67,68,76,77,78,79,81,83,85,86,88,93,95,97,98,99,100,101,102,106,111,113,114,115,121,122,125,126,128,130,132,133,134,135,138,140,143,145,146,147,149,150,153,154,156,157,160,161,164,166,169,170,174,175,179,182,185,186,188,189,190,191,193,194,198,199,200,201,204,205,207,208,210,212,213,214,215,216,219,220,221,222,223,224,226,228,229,232,233,234,237,238,239,241,242,246,247,253,254,255,258,260,265,266,267,269,271,272,273,274,276,277,278,280,282,283,285,287,288,289,291,293,295,298,299,300,301,304,305,306,310,311,314,315,322,328,329,331,333,335,336,339,340,344,346,350,351,352,354,356,362,366,367,368,370,373,374,375,378,380,383,384,388,389,390,391,395,396,398,401,402,403,404,405,406,407,409,410,411,412,413,415,420,423,424,425,426,427,430,434,436,440,442,445,446,449,452,453,454,455,456,457,458,460,461,462,463,464,465,466,470,471,473,474,475,476,477,478,480,482,483,485,486,489,490,491,492,494,496,498,499]),
  female: Object.freeze([2,4,6,8,10,12,14,16,18,19,21,23,24,25,28,29,30,32,34,35,36,39,41,43,46,49,52,54,55,57,58,59,62,63,64,65,69,70,71,72,73,74,75,80,82,84,87,89,90,91,92,94,96,103,104,105,107,108,109,110,112,116,117,118,119,120,123,124,127,129,131,136,137,139,141,142,144,148,151,152,155,158,159,162,163,165,167,168,171,172,173,176,177,178,180,181,183,184,187,192,195,196,197,202,203,206,209,211,217,218,225,227,230,231,235,236,240,243,244,245,248,249,250,251,252,256,257,259,261,262,263,264,268,270,275,279,281,284,286,290,292,294,296,297,302,303,307,308,309,312,313,316,317,318,319,320,321,323,324,325,326,327,330,332,334,337,338,341,342,343,345,347,348,349,353,355,357,358,359,360,361,363,364,365,369,371,372,376,377,379,381,382,385,386,387,392,393,394,397,399,400,408,414,416,417,418,419,421,422,428,429,431,432,433,435,437,438,439,441,443,444,447,448,450,451,459,467,468,469,472,479,481,484,487,488,493,495,497,500]),
});

/* Compact metadata [gender(0=male,1=female), peopleGroup, tradeArchetype] for Batches 001-013 */
export const RENDERED_NPC_META = Object.freeze({1:[0,"human","carpenter"],2:[1,"human","herbalist"],3:[0,"dwarf","stonemason"],4:[1,"elf","forester"],5:[0,"halfling","baker"],6:[1,"human","weaver"],7:[0,"human","blacksmith"],8:[1,"elf","apothecary"],9:[0,"dwarf","miner"],10:[1,"halfling","gardener"],11:[0,"human","surveyor"],12:[1,"human","shepherd"],13:[0,"dwarf","tinker"],14:[1,"elf","scribe"],15:[0,"halfling","cooper"],16:[1,"human","shipwright"],17:[0,"human","wheelwright"],18:[1,"human","healer"],19:[1,"dwarf","sawyer"],20:[0,"elf","scout"],21:[1,"halfling","dairymaid"],22:[0,"human","mason"],23:[1,"human","tanner"],24:[1,"dwarf","armorer"],25:[1,"elf","dyer"],26:[0,"halfling","miller"],27:[0,"human","merchant_clerk"],28:[1,"human","midwife"],29:[1,"dwarf","quarryman"],30:[1,"human","potter"],31:[0,"elf","fletcher"],32:[1,"halfling","orchardist"],33:[0,"human","ditcher"],34:[1,"human","scholar"],35:[1,"dwarf","charcoal_burner"],36:[1,"elf","beekeeper"],37:[0,"halfling","thatcher"],38:[0,"human","watchman"],39:[1,"human","chandler"],40:[0,"human","drover"],41:[1,"elf","brickmaker"],42:[0,"halfling","weaver"],43:[1,"human","bowyer"],44:[0,"human","miller"],45:[0,"human","midwife"],46:[1,"dwarf","tanner"],47:[0,"elf","chandler"],48:[0,"halfling","stonecutter"],49:[1,"human","stonecutter"],50:[0,"human","cartwright"],51:[0,"human","apothecary"],52:[1,"dwarf","healer"],53:[0,"elf","herbalist"],54:[1,"halfling","tinker"],55:[1,"human","ropemaker"],56:[0,"human","fletcher"],57:[1,"human","carpenter"],58:[1,"dwarf","blacksmith"],59:[1,"elf","mason"],60:[0,"halfling","fletcher"],61:[0,"human","orchardist"],62:[1,"human","cheesemaker"],63:[1,"human","vintner"],64:[1,"dwarf","orchardist"],65:[1,"elf","herbalist"],66:[0,"halfling","shipwright"],67:[0,"human","glassblower"],68:[0,"human","wheelwright"],69:[1,"human","bowyer"],70:[1,"dwarf","miller"],71:[1,"elf","forester"],72:[1,"halfling","forester"],73:[1,"human","butcher"],74:[1,"human","scribe"],75:[1,"human","glassblower"],76:[0,"dwarf","cooper"],77:[0,"elf","clerk"],78:[0,"halfling","fletcher"],79:[0,"human","carpenter"],80:[1,"human","tanner"],81:[0,"human","wheelwright"],82:[1,"dwarf","baker"],83:[0,"elf","cobbler"],84:[1,"halfling","healer"],85:[0,"human","wheelwright"],86:[0,"human","fletcher"],87:[1,"human","apothecary"],88:[0,"dwarf","cartwright"],89:[1,"elf","cheesemaker"],90:[1,"halfling","glassblower"],91:[1,"human","scribe"],92:[1,"human","herbalist"],93:[0,"human","shipwright"],94:[1,"dwarf","butcher"],95:[0,"elf","woodcutter"],96:[1,"halfling","brickmaker"],97:[0,"human","shepherd"],98:[0,"human","watchmaker"],99:[0,"human","blacksmith"],100:[0,"dwarf","woodcutter"],101:[0,"elf","stonecutter"],102:[0,"halfling","carpenter"],103:[1,"human","forester"],104:[1,"human","weaver"],105:[1,"human","stonecutter"],106:[0,"dwarf","ropemaker"],107:[1,"elf","ropemaker"],108:[1,"halfling","wheelwright"],109:[1,"human","cartwright"],110:[1,"human","stonecutter"],111:[0,"human","carpenter"],112:[1,"dwarf","beekeeper"],113:[0,"elf","herbalist"],114:[0,"halfling","cartwright"],115:[0,"human","midwife"],116:[1,"human","apothecary"],117:[1,"human","bellfounder"],118:[1,"dwarf","farrier"],119:[1,"elf","weaver"],120:[1,"halfling","midwife"],121:[0,"cinderkin","glassblower"],122:[0,"halfling","wheelwright"],123:[1,"aetherborn","carpenter"],124:[1,"duskkin","fletcher"],125:[0,"duskkin","watchmaker"],126:[0,"human","glassblower"],127:[1,"ashkin","stonecutter"],128:[0,"tuskkin","apothecary"],129:[1,"halfling","fletcher"],130:[0,"cinderkin","saddler"],131:[1,"ashkin","scribe"],132:[0,"aetherborn","dyer"],133:[0,"human","miller"],134:[0,"duskkin","tanner"],135:[0,"human","fuller"],136:[1,"tidekin","tanner"],137:[1,"duskkin","vintner"],138:[0,"dwarf","cobbler"],139:[1,"tuskkin","glassblower"],140:[0,"ashkin","shipwright"],141:[1,"dwarf","cheesemaker"],142:[1,"ashkin","stonecutter"],143:[0,"aetherborn","stonecutter"],144:[1,"aetherborn","joiner"],145:[0,"tuskkin","butcher"],146:[0,"tidekin","cartwright"],147:[0,"tidekin","tinker"],148:[1,"tuskkin","tanner"],149:[0,"elf","tailor"],150:[0,"tidekin","glassblower"],151:[1,"tidekin","brickmaker"],152:[1,"cinderkin","brewer"],153:[0,"cinderkin","farrier"],154:[0,"human","bellfounder"],155:[1,"cinderkin","bellfounder"],156:[0,"ashkin","watchmaker"],157:[0,"elf","midwife"],158:[1,"duskkin","mason"],159:[1,"aetherborn","bellfounder"],160:[0,"duskkin","potter"],161:[0,"human","mason"],162:[1,"aetherborn","cartwright"],163:[1,"dwarf","cooper"],164:[0,"tuskkin","fuller"],165:[1,"halfling","vintner"],166:[0,"aetherborn","woodcutter"],167:[1,"aetherborn","woodcutter"],168:[1,"tidekin","carpenter"],169:[0,"ashkin","orchardist"],170:[0,"elf","ropemaker"],171:[1,"human","orchardist"],172:[1,"ashkin","ropemaker"],173:[1,"elf","cobbler"],174:[0,"halfling","brewer"],175:[0,"human","tanner"],176:[1,"tuskkin","glassblower"],177:[1,"aetherborn","blacksmith"],178:[1,"cinderkin","mason"],179:[0,"ashkin","brewer"],180:[1,"cinderkin","orchardist"],181:[1,"aetherborn","forester"],182:[0,"elf","farrier"],183:[1,"tidekin","woodcutter"],184:[1,"tidekin","cooper"],185:[0,"tuskkin","tailor"],186:[0,"cinderkin","wheelwright"],187:[1,"cinderkin","shipwright"],188:[0,"human","cobbler"],189:[0,"halfling","shepherd"],190:[0,"cinderkin","apothecary"],191:[0,"dwarf","stonecutter"],192:[1,"duskkin","stonecutter"],193:[0,"duskkin","watchmaker"],194:[0,"duskkin","blacksmith"],195:[1,"duskkin","butcher"],196:[1,"tidekin","cooper"],197:[1,"tuskkin","scribe"],198:[0,"tidekin","baker"],199:[0,"ashkin","dyer"],200:[0,"dwarf","charcoal burner"],201:[0,"elf","woodcutter"],202:[1,"cinderkin","cheesemaker"],203:[1,"ashkin","farrier"],204:[0,"cinderkin","carpenter"],205:[0,"tuskkin","glassblower"],206:[1,"halfling","wheelwright"],207:[0,"ashkin","baker"],208:[0,"duskkin","blacksmith"],209:[1,"ashkin","cheesemaker"],210:[0,"halfling","midwife"],211:[1,"ashkin","wheelwright"],212:[0,"duskkin","mason"],213:[0,"tuskkin","clerk"],214:[0,"tidekin","scribe"],215:[0,"human","saddler"],216:[0,"cinderkin","cheesemaker"],217:[1,"elf","blacksmith"],218:[1,"cinderkin","baker"],219:[0,"dwarf","farrier"],220:[0,"ashkin","wheelwright"],221:[0,"tuskkin","charcoal burner"],222:[0,"aetherborn","forester"],223:[0,"human","brewer"],224:[0,"aetherborn","shipwright"],225:[1,"tuskkin","midwife"],226:[0,"tidekin","watchmaker"],227:[1,"tidekin","fuller"],228:[0,"human","cooper"],229:[0,"aetherborn","carpenter"],230:[1,"cinderkin","mason"],231:[1,"human","cartwright"],232:[0,"duskkin","healer"],233:[0,"tidekin","bowyer"],234:[0,"tuskkin","healer"],235:[1,"duskkin","cobbler"],236:[1,"elf","ropemaker"],237:[0,"duskkin","saddler"],238:[0,"dwarf","brewer"],239:[0,"aetherborn","beekeeper"],240:[1,"aetherborn","woodcutter"],241:[0,"tidekin","shepherd"],242:[0,"dwarf","dyer"],243:[1,"tuskkin","watchmaker"],244:[1,"cinderkin","potter"],245:[1,"ashkin","apothecary"],246:[0,"elf","cooper"],247:[0,"dwarf","butcher"],248:[1,"duskkin","herbalist"],249:[1,"halfling","apothecary"],250:[1,"human","tinker"],251:[1,"ashkin","butcher"],252:[1,"aetherborn","tailor"],253:[0,"tidekin","tinker"],254:[0,"tuskkin","herbalist"],255:[0,"tidekin","vintner"],256:[1,"tidekin","cheesemaker"],257:[1,"duskkin","tanner"],258:[0,"cinderkin","cobbler"],259:[1,"ashkin","tinker"],260:[0,"tuskkin","stonecutter"],261:[1,"aetherborn","orchardist"],262:[1,"human","carpenter"],263:[1,"halfling","brickmaker"],264:[1,"halfling","clerk"],265:[0,"aetherborn","wheelwright"],266:[0,"cinderkin","tanner"],267:[0,"duskkin","bowyer"],268:[1,"aetherborn","shipwright"],269:[0,"tuskkin","wheelwright"],270:[1,"ashkin","vintner"],271:[0,"duskkin","watchmaker"],272:[0,"tuskkin","wheelwright"],273:[0,"cinderkin","bellfounder"],274:[0,"duskkin","forester"],275:[1,"cinderkin","bellfounder"],276:[0,"human","chandler"],277:[0,"elf","shipwright"],278:[0,"aetherborn","bellfounder"],279:[1,"ashkin","cartwright"],280:[0,"tidekin","tanner"],281:[1,"aetherborn","cheesemaker"],282:[0,"tuskkin","cobbler"],283:[0,"duskkin","fuller"],284:[1,"human","watchmaker"],285:[0,"cinderkin","apothecary"],286:[1,"duskkin","fletcher"],287:[0,"tidekin","mason"],288:[0,"tidekin","miller"],289:[0,"tuskkin","glassblower"],290:[1,"elf","herbalist"],291:[0,"tuskkin","charcoal burner"],292:[1,"tuskkin","tinker"],293:[0,"tidekin","woodcutter"],294:[1,"duskkin","joiner"],295:[0,"duskkin","clerk"],296:[1,"halfling","potter"],297:[1,"ashkin","tailor"],298:[0,"cinderkin","shepherd"],299:[0,"tuskkin","blacksmith"],300:[0,"ashkin","dyer"],301:[0,"human","forester"],302:[1,"ashkin","mason"],303:[1,"cinderkin","fuller"],304:[0,"aetherborn","shipwright"],305:[0,"dwarf","woodcutter"],306:[0,"elf","brewer"],307:[1,"dwarf","glassblower"],308:[1,"tidekin","charcoal burner"],309:[1,"ashkin","joiner"],310:[0,"aetherborn","brewer"],311:[0,"tuskkin","joiner"],312:[1,"cinderkin","watchmaker"],313:[1,"halfling","miller"],314:[0,"duskkin","tanner"],315:[0,"dwarf","woodcutter"],316:[1,"human","vintner"],317:[1,"ashkin","mason"],318:[1,"cinderkin","joiner"],319:[1,"tidekin","butcher"],320:[1,"aetherborn","mason"],321:[1,"ashkin","glassblower"],322:[0,"tidekin","dyer"],323:[1,"elf","herbalist"],324:[1,"cinderkin","charcoal burner"],325:[1,"duskkin","butcher"],326:[1,"dwarf","cooper"],327:[1,"elf","wheelwright"],328:[0,"duskkin","vintner"],329:[0,"aetherborn","herbalist"],330:[1,"tuskkin","woodcutter"],331:[0,"duskkin","herbalist"],332:[1,"elf","cooper"],333:[0,"tidekin","forester"],334:[1,"tidekin","carpenter"],335:[0,"ashkin","midwife"],336:[0,"cinderkin","ropemaker"],337:[1,"tidekin","fletcher"],338:[1,"human","glassblower"],339:[0,"aetherborn","joiner"],340:[0,"duskkin","charcoal burner"],341:[1,"tuskkin","bellfounder"],342:[1,"aetherborn","baker"],343:[1,"aetherborn","shipwright"],344:[0,"ashkin","cartwright"],345:[1,"cinderkin","forester"],346:[0,"duskkin","bowyer"],347:[1,"human","scribe"],348:[1,"ashkin","charcoal burner"],349:[1,"aetherborn","carpenter"],350:[0,"cinderkin","shipwright"],351:[0,"dwarf","mason"],352:[0,"tuskkin","butcher"],353:[1,"halfling","healer"],354:[0,"tuskkin","tinker"],355:[1,"halfling","cartwright"],356:[0,"human","glassblower"],357:[1,"cinderkin","mason"],358:[1,"tidekin","fuller"],359:[1,"ashkin","bellfounder"],360:[1,"tuskkin","brewer"],361:[1,"aetherborn","healer"],362:[0,"aetherborn","saddler"],363:[1,"dwarf","vintner"],364:[1,"cinderkin","farrier"],365:[1,"dwarf","tailor"],366:[0,"elf","dyer"],367:[0,"cinderkin","herbalist"],368:[0,"tidekin","stonecutter"],369:[1,"tidekin","shipwright"],370:[0,"human","bellfounder"],371:[1,"halfling","charcoal burner"],372:[1,"tidekin","shipwright"],373:[0,"ashkin","bellfounder"],374:[0,"aetherborn","orchardist"],375:[0,"duskkin","tinker"],376:[1,"ashkin","charcoal burner"],377:[1,"cinderkin","clerk"],378:[0,"aetherborn","tinker"],379:[1,"human","farrier"],380:[0,"tuskkin","carpenter"],381:[1,"dwarf","midwife"],382:[1,"tidekin","cooper"],383:[0,"ashkin","brickmaker"],384:[0,"halfling","cobbler"],385:[1,"tuskkin","weaver"],386:[1,"cinderkin","cobbler"],387:[1,"ashkin","tinker"],388:[0,"duskkin","fuller"],389:[0,"aetherborn","woodcutter"],390:[0,"ashkin","charcoal burner"],391:[0,"duskkin","bellfounder"],392:[1,"duskkin","chandler"],393:[1,"tuskkin","watchmaker"],394:[1,"tuskkin","herbalist"],395:[0,"tuskkin","chandler"],396:[0,"tidekin","woodcutter"],397:[1,"duskkin","weaver"],398:[0,"elf","bowyer"],399:[1,"human","woodcutter"],400:[1,"cinderkin","forester"],401:[0,"halfling","beekeeper"],402:[0,"elf","beekeeper"],403:[0,"duskkin","apothecary"],404:[0,"dwarf","butcher"],405:[0,"cinderkin","stonecutter"],406:[0,"ashkin","shepherd"],407:[0,"dwarf","vintner"],408:[1,"duskkin","brickmaker"],409:[0,"elf","healer"],410:[0,"tuskkin","joiner"],411:[0,"aetherborn","chandler"],412:[0,"tuskkin","apothecary"],413:[0,"duskkin","cartwright"],414:[1,"duskkin","orchardist"],415:[0,"human","brickmaker"],416:[1,"ashkin","fuller"],417:[1,"ashkin","bellfounder"],418:[1,"ashkin","orchardist"],419:[1,"dwarf","cooper"],420:[0,"human","baker"],421:[1,"cinderkin","joiner"],422:[1,"tidekin","fletcher"],423:[0,"tidekin","dyer"],424:[0,"cinderkin","apothecary"],425:[0,"tidekin","fuller"],426:[0,"duskkin","tinker"],427:[0,"cinderkin","bellfounder"],428:[1,"tuskkin","tailor"],429:[1,"aetherborn","tanner"],430:[0,"tidekin","bellfounder"],431:[1,"aetherborn","bowyer"],432:[1,"cinderkin","bowyer"],433:[1,"aetherborn","mason"],434:[0,"tuskkin","tanner"],435:[1,"ashkin","miller"],436:[0,"aetherborn","bellfounder"],437:[1,"human","cheesemaker"],438:[1,"halfling","carpenter"],439:[1,"tidekin","woodcutter"],440:[0,"tuskkin","miller"],441:[1,"ashkin","brewer"],442:[0,"halfling","joiner"],443:[1,"ashkin","butcher"],444:[1,"duskkin","vintner"],445:[0,"duskkin","brewer"],446:[0,"human","bowyer"],447:[1,"cinderkin","charcoal burner"],448:[1,"tuskkin","stonecutter"],449:[0,"aetherborn","cartwright"],450:[1,"ashkin","brewer"],451:[1,"tidekin","midwife"],452:[0,"aetherborn","butcher"],453:[0,"tuskkin","glassblower"],454:[0,"duskkin","scribe"],455:[0,"aetherborn","shipwright"],456:[0,"ashkin","beekeeper"],457:[0,"dwarf","cartwright"],458:[0,"duskkin","butcher"],459:[1,"dwarf","baker"],460:[0,"elf","bowyer"],461:[0,"ashkin","blacksmith"],462:[0,"human","fuller"],463:[0,"tuskkin","cooper"],464:[0,"tidekin","carpenter"],465:[0,"cinderkin","weaver"],466:[0,"halfling","apothecary"],467:[1,"tuskkin","glassblower"],468:[1,"cinderkin","weaver"],469:[1,"tidekin","blacksmith"],470:[0,"human","woodcutter"],471:[0,"elf","tailor"],472:[1,"aetherborn","bellfounder"],473:[0,"cinderkin","clerk"],474:[0,"tuskkin","bowyer"],475:[0,"cinderkin","chandler"],476:[0,"duskkin","apothecary"],477:[0,"aetherborn","shepherd"],478:[0,"dwarf","ropemaker"],479:[1,"tidekin","fuller"],480:[0,"tidekin","potter"],481:[1,"duskkin","bowyer"],482:[0,"human","ropemaker"],483:[0,"elf","tailor"],484:[1,"cinderkin","apothecary"],485:[0,"cinderkin","wheelwright"],486:[0,"duskkin","forester"],487:[1,"dwarf","bellfounder"],488:[1,"duskkin","charcoal burner"],489:[0,"tuskkin","cobbler"],490:[0,"ashkin","brickmaker"],491:[0,"halfling","saddler"],492:[0,"aetherborn","farrier"],493:[1,"aetherborn","stonecutter"],494:[0,"halfling","wheelwright"],495:[1,"tidekin","cartwright"],496:[0,"tuskkin","apothecary"],497:[1,"tidekin","apothecary"],498:[0,"human","joiner"],499:[0,"cinderkin","clerk"],500:[1,"ashkin","fuller"]});

export function getRenderedNpcMeta(n) {
  const row = RENDERED_NPC_META[Number(n)];
  if (!row) return null;
  return { gender: row[0] ? "female" : "male", species: row[1], trade: row[2] };
}

export const npcIdOf = (n) => `npc_${String(n).padStart(4, "0")}`;

const normalizeTradeToken = (t) => String(t || "").toLowerCase().replace(/[^a-z]+/g, "_").replace(/^_|_$/g, "");
const tradeMatches = (candTrade, wantTrade) => {
  if (!candTrade || !wantTrade) return false;
  const a = normalizeTradeToken(candTrade), b = normalizeTradeToken(wantTrade);
  if (!a || !b) return false;
  return a === b || a.includes(b) || b.includes(a);
};

/* Pick a rendered identity for a new person: deterministic from their town id,
   gender-matched, species/family/trade-aware, skipping living identities.
   Pool exhaustion:
     1. Fresh pool (neither living nor in deadOrder) — preferred.
     2. Dead reuse (oldest grave first from opts.deadOrder, gender-matched, not living).
     3. Hard exhaustion (every gender-matched ID is simultaneously held by a living person):
        return 0 (drawn-face fallback) rather than stealing from a living person. */
export function assignNpcIdentity(personId, female, taken = new Set(), opts = {}) {
  const pool = female ? RENDERED_NPC_POOL.female : RENDERED_NPC_POOL.male;
  const poolSet = new Set(pool);
  const wantSpecies = opts?.species || opts?.familySpecies || null;
  const wantTrade = opts?.trade || null;
  const deadOrder = Array.isArray(opts?.deadOrder) ? opts.deadOrder : [];
  const deadSet = new Set(deadOrder);

  const pickDeterministic = (arr) => {
    const idx = Math.abs((personId * 2654435761) >>> 0) % arr.length;
    return arr[idx];
  };

  const fresh = pool.filter((n) => !taken.has(n) && !deadSet.has(n));
  if (fresh.length) {
    if (wantSpecies || wantTrade) {
      const both = [], bySpecies = [], byTrade = [];
      for (const n of fresh) {
        const m = RENDERED_NPC_META[n];
        const spOk = Boolean(wantSpecies && m && m[1] === wantSpecies);
        const trOk = Boolean(wantTrade && m && tradeMatches(m[2], wantTrade));
        if (spOk && trOk) both.push(n);
        else if (spOk) bySpecies.push(n);
        else if (trOk) byTrade.push(n);
      }
      if (both.length) return pickDeterministic(both);
      if (bySpecies.length) return pickDeterministic(bySpecies);
      if (byTrade.length) return pickDeterministic(byTrade);
    }
    return pickDeterministic(fresh);
  }

  /* Fresh pool exhausted: reuse only from the dead, oldest grave first, never stealing from living */
  for (const n of deadOrder) {
    if (poolSet.has(n) && !taken.has(n)) return n;
  }

  /* Any remaining non-living ID in pool (defensive if deadOrder omitted) */
  const anyFree = pool.filter((n) => !taken.has(n));
  if (anyFree.length) return pickDeterministic(anyFree);

  /* Hard exhaustion: every gender-matched identity is held by a living person — never steal */
  return 0;
}

/* Age-aware biography: the same identity read at the age they entered town and
   the age they are now. When liveContext is supplied from villagers.js, live
   in-game kin, marriage, children, home, and trade take precedence so card text
   never contradicts the simulation. */
export function ageAwareBio(rec, age, entryAge = age, lifeEvents = [], liveContext = null) {
  if (!rec) return "";
  const a = Math.max(0, Math.floor(age)), ea = Math.max(0, Math.floor(entryAge));
  const first = String(liveContext?.firstName || rec.name || "").split(" ")[0];
  const trade = (liveContext?.trade && !/^(child|newborn|little one|gathers wood and stone|elder)$/i.test(liveContext.trade))
    ? liveContext.trade.toLowerCase()
    : rec.tradeArchetype;
  let fam = "";
  if (liveContext) {
    const parts = [];
    if (liveContext.spouseName) parts.push(`married to ${liveContext.spouseName}`);
    if (liveContext.childrenCount > 0) parts.push(`${liveContext.childrenCount === 1 ? "one child" : `${liveContext.childrenCount} children`}`);
    if (!parts.length && Array.isArray(liveContext.parentsNames) && liveContext.parentsNames.length) {
      parts.push(`child of ${liveContext.parentsNames.join(" and ")}`);
    }
    if (liveContext.homeLabel) parts.push(`lives at the ${liveContext.homeLabel.toLowerCase()}`);
    fam = parts.join(", ");
  } else if (rec.family) {
    fam = typeof rec.family === "string" ? rec.family : (rec.family.householdRole || "");
  }
  const skills = Array.isArray(rec.skills) ? rec.skills.slice(0, 3).join(", ") : "";
  const grewHere = ea < 13 && a >= 13;
  let text;
  if (a < 4) {
    text = `${first} is ${a < 1 ? "not yet one" : a} and knows the town by its sounds and faces. ${fam ? `Family: ${fam}. ` : ""}No trade or skills yet — everything is still ahead.`;
  } else if (a < 13) {
    text = `${first}, ${a}, is a child of ${rec.originRegion}. ${ea < a ? "Growing up in this town, " : ""}${fam ? `family: ${fam}. ` : ""}Old enough for chores and errands, too young for a trade.`;
  } else if (a < 18) {
    text = `${first}, ${a}, ${grewHere ? "grew up here after arriving as a small child" : `came to town at ${ea} with a childhood already lived in ${rec.originRegion}`}. Apprenticing toward ${trade}${skills ? `; early skills: ${skills}` : ""}.${fam ? ` ${fam[0].toUpperCase() + fam.slice(1)}.` : ""} ${rec.shortBio || ""}`;
  } else if (a < 55) {
    text = `${rec.shortBio || `${first} of ${rec.originRegion}.`} ${ea < a ? `Came to town at ${ea}; now ${a}. ` : ""}Trade: ${trade}${skills ? `; skills: ${skills}` : ""}.${fam ? ` Family: ${fam}.` : ""}${rec.desires ? ` Wants: ${Array.isArray(rec.desires) ? rec.desires[0] : rec.desires}.` : ""}`;
  } else {
    text = `${first}, ${a}, has lived ${ea < a ? `in this town since age ${ea}` : "a long life"}${rec.originRegion ? `, out of ${rec.originRegion}` : ""}. ${rec.shortBio || ""} A lifetime of ${trade} behind them${skills ? ` (${skills})` : ""}; now an elder whose memory is part of the town.${fam ? ` Family: ${fam}.` : ""}`;
  }
  const ev = (lifeEvents || []).filter(Boolean).slice(-6);
  if (ev.length) text += ` In this town: ${ev.join("; ")}.`;
  return text.replace(/\s+/g, " ").trim();
}

/* Lazy batch-manifest cache shared by person cards and grave cards */
const batchManifestCache = new Map();
export function clearBatchManifestCache() { batchManifestCache.clear(); }
export async function loadBatchManifestCached(batchNum, fetcher = null) {
  const key = String(batchNum).padStart(3, "0");
  if (batchManifestCache.has(key)) return batchManifestCache.get(key);
  const promise = (async () => {
    if (typeof fetcher === "function") return await fetcher(key);
    if (typeof fetch !== "function") return null;
    const res = await fetch(new URL(`../data/npc-batch-${key}-manifest.json`, import.meta.url).href);
    if (!res.ok) return null;
    return await res.json();
  })().catch(() => null);
  batchManifestCache.set(key, promise);
  const result = await promise;
  if (!result) batchManifestCache.delete(key);
  return result;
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
