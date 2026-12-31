/* Sections 12, 15, 16, 17 — Live UI Companion for Settlers/Portraits,
   Wonders & Living World, Civic Society & Bounded Magic, and Isolated Dev Sandbox.
   Zero overlap with core Realm simulation; attaches lazily to C.R. */

import { PROVISIONAL_STATUS } from "./provisional-config.js";
import {
  NpcIdentityRegistry,
  NPC_AGE_STAGES,
  renderNpcPortraitSlotHTML,
} from "./npc-identity.js";
import {
  SupplyChainProgressionGate,
  DevSandboxSession,
  DIFFICULTY_PRESETS,
  createTownSettings,
  SANDBOX_SAVE_NAMESPACE,
  NORMAL_SAVE_NAMESPACE,
} from "./sandbox-and-progression.js";
import {
  WONDER_TEMPLATES,
  WonderProjectManager,
  evaluateDayNightSchedule,
  generateImperfect1300Forecast,
  LivingWorldEcology,
} from "./world-living-systems.js";
import {
  EducationRegistry,
  JusticeSystem,
  ReligionSystem,
  BoundedMagicSystem,
} from "./civic-society-and-magic.js";

/* Ensure Sections 12/15/16/17 controllers exist on Realm */
export function ensureWorldCivicSystems(R, { batch001Manifest = null } = {}) {
  if (!R) return null;
  if (!R.npcRegistry) {
    R.npcRegistry = new NpcIdentityRegistry(batch001Manifest || null);
  } else if (batch001Manifest && R.npcRegistry.identities.size === 0) {
    R.npcRegistry.loadManifest(batch001Manifest);
  }
  if (!R.progressionGate) R.progressionGate = new SupplyChainProgressionGate();
  if (!R.townSettings) R.townSettings = createTownSettings({ preset: "standard" });
  if (!R.sandboxSession) R.sandboxSession = new DevSandboxSession();
  if (!R.wonders) R.wonders = new WonderProjectManager();
  if (!R.ecology) R.ecology = new LivingWorldEcology();
  if (!R.education) R.education = new EducationRegistry();
  if (!R.justice) R.justice = new JusticeSystem();
  if (!R.religion) R.religion = new ReligionSystem();
  if (!R.magic) R.magic = new BoundedMagicSystem();
  return {
    npcRegistry: R.npcRegistry,
    progressionGate: R.progressionGate,
    townSettings: R.townSettings,
    sandboxSession: R.sandboxSession,
    wonders: R.wonders,
    ecology: R.ecology,
    education: R.education,
    justice: R.justice,
    religion: R.religion,
    magic: R.magic,
  };
}

/* Load Batch 001 manifest asynchronously in browser context if not already loaded */
export async function loadBatch001IntoRegistry(registry, baseUrl = "./") {
  if (!registry || registry.identities.size > 0) return registry?.identities?.size || 0;
  if (typeof fetch !== "function") return 0;
  try {
    const url = new URL("data/npc-batch-001-manifest.json", baseUrl).href;
    const res = await fetch(url);
    if (!res.ok) return 0;
    const data = await res.json();
    return registry.loadManifest(data);
  } catch (_) {
    return 0;
  }
}

export function createWorldCivicSheets({ C, el, sheet, toast, onBackToHub } = {}) {
  if (!C || !C.R) return null;
  const R = C.R;
  const sys = ensureWorldCivicSystems(R);
  let selectedStageAge = 24;
  let selectedPeople = "";

  /* Lazily fetch Batch 001 in browser */
  if (typeof window !== "undefined" && typeof fetch === "function") {
    loadBatch001IntoRegistry(sys.npcRegistry, new URL("../", import.meta.url).href);
  }

  /* ---------- Section 12: Settlers & NPC Portrait Library Sheet ---------- */
  function openSettlersSheet() {
    const list = sys.npcRegistry.list(selectedPeople ? { peopleGroup: selectedPeople } : {});
    const peopleFilters = ["", "human", "dwarf", "elf", "halfling"].map((pg) =>
      el(
        "button",
        {
          type: "button",
          "aria-pressed": String(selectedPeople === pg),
          onclick: () => {
            selectedPeople = pg;
            openSettlersSheet();
          },
        },
        pg ? pg[0].toUpperCase() + pg.slice(1) : "All"
      )
    );
    const stageButtons = NPC_AGE_STAGES.map((st) => {
      const sampleAge = Math.round((st.minAge + Math.min(st.maxAge, 70)) / 2);
      return el(
        "button",
        {
          type: "button",
          "aria-pressed": String(selectedStageAge === sampleAge),
          onclick: () => {
            selectedStageAge = sampleAge;
            openSettlersSheet();
          },
        },
        st.label
      );
    });

    const cards = list.slice(0, 12).map((npc) => {
      const resolved = sys.npcRegistry.resolvePortrait(npc.id, selectedStageAge);
      const wrap = el("div", { class: "npc-roster-card" });
      wrap.innerHTML =
        renderNpcPortraitSlotHTML(resolved) +
        `<div class="npc-roster-meta">` +
        `<b>${npc.name}</b>` +
        `<small>${npc.peopleGroup} · ${npc.tradeArchetype} · ${npc.originRegion}</small>` +
        `<p>${npc.shortBio}</p>` +
        `</div>`;
      return wrap;
    });

    sheet(
      "settlers-portraits",
      "Settlers & NPC Portraits",
      el(
        "p",
        { class: "fine" },
        `Batch 001 loaded: ${sys.npcRegistry.identities.size} identities × 5 life stages (${sys.npcRegistry.identities.size * 5} portrait slots). 512 Argus building plates untouched.`
      ),
      el("div", { class: "seg" }, ...peopleFilters),
      el("h3", {}, "Preview Life Stage"),
      el("div", { class: "seg" }, ...stageButtons),
      el("div", { class: "npc-roster-grid" }, ...(cards.length ? cards : [el("p", { class: "fine" }, "Manifest loading or empty.")])),
      el("div", { class: "acts" }, onBackToHub ? el("button", { type: "button", class: "act", onclick: onBackToHub }, "Back to Realm") : null)
    );
  }

  /* ---------- Section 16: Wonders, Weather & Living World Sheet ---------- */
  function openWondersWorldSheet() {
    const forecast = generateImperfect1300Forecast("rain");
    const dayNight = evaluateDayNightSchedule(14, { hasStreetLanterns: false });
    const ecoSnap = typeof sys.ecology.snapshot === "function" ? sys.ecology.snapshot() : sys.ecology;

    const wonderRows = Object.values(WONDER_TEMPLATES).map((w) => {
      const active = sys.wonders.projects?.get?.(w.id);
      return el(
        "div",
        { class: "row" },
        el(
          "span",
          {},
          el("b", {}, w.label),
          el("small", {}, active ? `Stage ${active.stageIndex + 1} · ${active.status}` : `${w.stages.length} stages · partial usability supported`)
        ),
        el(
          "button",
          {
            type: "button",
            class: "act",
            disabled: Boolean(active),
            onclick: () => {
              if (typeof sys.wonders.startProject === "function") {
                sys.wonders.startProject(w.id, { day: Math.floor((R.t || 0) / 60) });
                toast?.(`Surveyed foundation for ${w.label}.`, 3200);
                openWondersWorldSheet();
              }
            },
          },
          active ? "Active" : "Survey"
        )
      );
    });

    sheet(
      "wonders-world",
      "Wonders & Living World",
      el("p", { class: "fine" }, `Staged multi-season projects & 1300s imperfect weather (${PROVISIONAL_STATUS}).`),
      el("h3", {}, "Wonders"),
      ...wonderRows,
      el("h3", {}, "1300s Forecast & Day/Night"),
      el("p", {}, `Forecast omen: ${forecast.spokenHint || forecast.predicted || "Unsettled skies"} (exact future guaranteed: ${forecast.exactFutureGuaranteed ? "yes" : "no"}).`),
      el("p", { class: "fine" }, `Schedule: ${dayNight.phase || "day"} · night work penalty applies after dusk.`),
      el("h3", {}, "Ecology"),
      el("p", { class: "fine" }, `Soil quality: ${ecoSnap?.soilQuality ?? "tracked"} · Wildlife & sanitation scale with density.`),
      el("div", { class: "acts" }, onBackToHub ? el("button", { type: "button", class: "act", onclick: onBackToHub }, "Back to Realm") : null)
    );
  }

  /* ---------- Section 17: Civic Society & Bounded Magic Sheet ---------- */
  function openCivicSheet() {
    const specialists = sys.education.specialists ? sys.education.specialists.size : 0;
    const cases = Array.isArray(sys.justice.cases) ? sys.justice.cases.length : 0;
    const clergy = Array.isArray(sys.religion.clergy) ? sys.religion.clergy.length : 0;
    const mages = Array.isArray(sys.magic.mages) ? sys.magic.mages.length : 0;

    sheet(
      "civic-society",
      "Civic Society & Magic",
      el("p", { class: "fine" }, "Education lives in named specialists; justice names perpetrators; religion enforces Section 7 guardrails; magic uses zero reagents or mana."),
      el(
        "div",
        { class: "fort-stat-grid" },
        el("div", {}, el("small", {}, "Named Specialists"), el("b", {}, String(specialists))),
        el("div", {}, el("small", {}, "Justice Cases"), el("b", {}, String(cases))),
        el("div", {}, el("small", {}, "Clergy"), el("b", {}, String(clergy))),
        el("div", {}, el("small", {}, "Gifted Mages (0 cost)"), el("b", {}, String(mages)))
      ),
      el("div", { class: "acts" }, onBackToHub ? el("button", { type: "button", class: "act", onclick: onBackToHub }, "Back to Realm") : null)
    );
  }

  /* ---------- Section 15: Difficulty & Isolated Dev Sandbox Sheet ---------- */
  function openSandboxSheet() {
    const presetButtons = Object.keys(DIFFICULTY_PRESETS).map((key) =>
      el(
        "button",
        {
          type: "button",
          "aria-pressed": String(R.townSettings.preset === key),
          onclick: () => {
            R.townSettings = createTownSettings({ preset: key });
            toast?.(`Town difficulty preset set to ${key}.`, 2800);
            openSandboxSheet();
          },
        },
        key[0].toUpperCase() + key.slice(1)
      )
    );

    sheet(
      "sandbox-difficulty",
      "Difficulty & Dev Sandbox",
      el("p", { class: "fine" }, `Sandbox namespace "${SANDBOX_SAVE_NAMESPACE}" is strictly isolated from normal saves ("${NORMAL_SAVE_NAMESPACE}").`),
      el("h3", {}, "Difficulty Preset"),
      el("div", { class: "seg" }, ...presetButtons),
      el("h3", {}, "Accessibility Defaults"),
      el("p", { class: "fine" }, `Icon + color always: ${R.townSettings.accessibility?.iconAndColorAlways ? "On" : "Off"} · Min tap target: ${R.townSettings.accessibility?.minTapTargetPx || 44}px.`),
      el("div", { class: "acts" }, onBackToHub ? el("button", { type: "button", class: "act", onclick: onBackToHub }, "Back to Realm") : null)
    );
  }

  return {
    systems: sys,
    openSettlersSheet,
    openWondersWorldSheet,
    openCivicSheet,
    openSandboxSheet,
  };
}
