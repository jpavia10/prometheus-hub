/* Sections 12, 15, 16, 17 — Live UI Companion for Settlers/Portraits,
   Wonders & Living World, Civic Society & Bounded Magic, and Isolated Dev Sandbox.
   Zero overlap with core Realm simulation; reads C.R dynamically so new-town
   swaps never hold a stale Realm reference. */

import { PROVISIONAL_STATUS } from "./provisional-config.js";
import {
  NpcIdentityRegistry,
  NPC_AGE_STAGES,
  NPC_PEOPLE_GROUPS,
  renderNpcPortraitSlotHTML,
  hydrateNpcPortraits,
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

export function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const CIVIC_BUILDING_LABELS = Object.freeze({
  school: "School",
  court: "Courthouse",
  chapel: "Chapel",
  minster: "Minster",
  library: "Library",
  scriptorium: "Scriptorium",
  healer: "Healer's House",
  apothecary: "Apothecary",
  theater: "Theater",
  bathhouse: "Bathhouse",
  firehouse: "Firehouse",
  magery: "Mage Tower",
});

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
export async function loadBatch001IntoRegistry(registry, baseUrl = "./", { onLoaded = null } = {}) {
  if (!registry || registry.identities.size > 0) return registry?.identities?.size || 0;
  if (typeof fetch !== "function") return 0;
  try {
    const url = new URL("data/npc-batch-001-manifest.json", baseUrl).href;
    const res = await fetch(url);
    if (!res.ok) return 0;
    const data = await res.json();
    const count = registry.loadManifest(data);
    if (count > 0 && typeof onLoaded === "function") onLoaded(count);
    return count;
  } catch (_) {
    return 0;
  }
}

/* Derive live weather key from Scene/Realm state (never hardcoded) */
export function resolveLiveWeatherKey(R, S) {
  const stormRain = S?.storm?.rain || 0;
  if (R?.storm || stormRain > 0.65 || S?.wx === "storm") return "storm";
  if (R?.chill > 0.65 || S?.wx === "snow") return "snow";
  if (stormRain > 0.15 || S?.wx === "rain") return "rain";
  if (S?.wx === "mud") return "mud";
  if (S?.wx === "drought") return "drought";
  return "clear";
}

export function createWorldCivicSheets({
  C,
  W = null,
  S = null,
  el,
  sheet,
  toast,
  storage = null,
  doc = typeof document !== "undefined" ? document : null,
  onBackToHub,
} = {}) {
  if (!C || !C.R) return null;
  let lastRealmRef = C.R;
  let selectedStageAge = 24;
  let selectedPeople = "";
  let pageIndex = 0;
  const PAGE_SIZE = 12;
  let settlersSheetOpen = false;

  function getR() {
    const cur = C?.R || null;
    if (cur && cur !== lastRealmRef) {
      lastRealmRef = cur;
      selectedPeople = "";
      pageIndex = 0;
      settlersSheetOpen = false;
    }
    return cur;
  }

  function getSys() {
    const cur = getR();
    return cur ? ensureWorldCivicSystems(cur) : null;
  }

  function getBlocks() {
    return (W && W.towns && W.towns.joseph) || [];
  }

  function getStorage() {
    if (storage) return storage;
    if (C?.storage) return C.storage;
    if (typeof localStorage !== "undefined") return localStorage;
    return null;
  }

  function isSettlersOpenNow() {
    const dlg = doc?.getElementById?.("sheet");
    if (dlg && typeof dlg.open === "boolean") {
      return Boolean(dlg.open && dlg.dataset?.k === "settlers-portraits");
    }
    return settlersSheetOpen;
  }

  /* Lazily fetch Batch 001 in browser and re-render Settlers sheet if open */
  const initSys = getSys();
  if (initSys && typeof window !== "undefined" && typeof fetch === "function") {
    loadBatch001IntoRegistry(initSys.npcRegistry, new URL("../", import.meta.url).href, {
      onLoaded: () => {
        if (isSettlersOpenNow()) openSettlersSheet();
      },
    });
  }

  /* ---------- Section 12: Settlers & NPC Portrait Library Sheet ---------- */
  function openSettlersSheet() {
    const sys = getSys();
    if (!sys) return;
    settlersSheetOpen = true;
    const list = sys.npcRegistry.list(selectedPeople ? { peopleGroup: selectedPeople } : {});
    const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    if (pageIndex >= totalPages) pageIndex = totalPages - 1;
    if (pageIndex < 0) pageIndex = 0;
    const start = pageIndex * PAGE_SIZE;
    const pageItems = list.slice(start, start + PAGE_SIZE);

    const peopleFilters = ["", ...NPC_PEOPLE_GROUPS].map((pg) =>
      el(
        "button",
        {
          type: "button",
          "aria-pressed": String(selectedPeople === pg),
          onclick: () => {
            selectedPeople = pg;
            pageIndex = 0;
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

    const cards = pageItems.map((npc) => {
      const resolved = sys.npcRegistry.resolvePortrait(npc.id, selectedStageAge);
      const wrap = el("div", { class: "npc-roster-card" });
      wrap.innerHTML =
        renderNpcPortraitSlotHTML(resolved) +
        `<div class="npc-roster-meta">` +
        `<b>${escapeHtml(npc.name)}</b>` +
        `<small>${escapeHtml(npc.peopleGroup)} · ${escapeHtml(npc.tradeArchetype)} · ${escapeHtml(npc.originRegion)}</small>` +
        `<p>${escapeHtml(npc.shortBio)}</p>` +
        `</div>`;
      return wrap;
    });

    const pager =
      list.length > PAGE_SIZE
        ? el(
            "div",
            { class: "acts npc-roster-pager" },
            el(
              "button",
              {
                type: "button",
                class: "act",
                disabled: pageIndex <= 0,
                onclick: () => {
                  pageIndex = Math.max(0, pageIndex - 1);
                  openSettlersSheet();
                },
              },
              "Prev Page"
            ),
            el(
              "span",
              { class: "fine" },
              `Page ${pageIndex + 1} / ${totalPages} (${start + 1}–${Math.min(start + PAGE_SIZE, list.length)} of ${list.length})`
            ),
            el(
              "button",
              {
                type: "button",
                class: "act",
                disabled: pageIndex >= totalPages - 1,
                onclick: () => {
                  pageIndex = Math.min(totalPages - 1, pageIndex + 1);
                  openSettlersSheet();
                },
              },
              "Next Page"
            )
          )
        : null;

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
      pager,
      el("div", { class: "acts" }, onBackToHub ? el("button", { type: "button", class: "act", onclick: onBackToHub }, "Back to Realm") : null)
    );
    hydrateNpcPortraits();
  }

  /* ---------- Section 16: Wonders, Weather & Living World Sheet ---------- */
  function openWondersWorldSheet() {
    const R = getR();
    const sys = getSys();
    if (!R || !sys) return;
    settlersSheetOpen = false;
    const blocks = getBlocks();
    const liveWeather = resolveLiveWeatherKey(R, S);
    const liveHour = Number.isFinite(S?.hour) ? S.hour : Number.isFinite(R.hour) ? R.hour : 6;
    const hasStreetLanterns =
      blocks.some((b) => b && (b.type === "lamp" || b.type === "lantern")) || Boolean(R.lamps && R.lamps.size > 0);

    const forecast = generateImperfect1300Forecast(liveWeather);
    const dayNight = evaluateDayNightSchedule(liveHour, { hasStreetLanterns });
    const ecoSnap = typeof sys.ecology.snapshot === "function" ? sys.ecology.snapshot() : sys.ecology;

    const allProjects = [...(sys.wonders.projects?.values?.() || [])];
    const wonderRows = Object.values(WONDER_TEMPLATES).map((w) => {
      const active = allProjects.find((p) => p.templateId === w.id) || sys.wonders.projects?.get?.(w.id);
      const statusText = active
        ? `Stage ${Math.min(active.stageIndex + 1, w.stages.length)}/${w.stages.length} · ${active.completed ? "Completed" : active.stageName}${active.delayReason ? ` (${active.delayReason})` : ""}`
        : `${w.stages.length} stages · partial usability from stage ${w.partialUseFromStage + 1}`;
      return el(
        "div",
        { class: "row" },
        el("span", {}, el("b", {}, w.label), el("small", {}, statusText)),
        el(
          "button",
          {
            type: "button",
            class: "act",
            disabled: Boolean(active),
            onclick: () => {
              if (typeof sys.wonders.startProject === "function") {
                sys.wonders.startProject(w.id, { day: Math.floor((R.t || 0) / 60) });
                C.keep?.();
                toast?.(`Surveyed foundation for ${w.label}.`, 3200);
                openWondersWorldSheet();
              }
            },
          },
          active ? (active.completed ? "Complete" : "Active") : "Survey"
        )
      );
    });

    sheet(
      "wonders-world",
      "Wonders & Living World",
      el("p", { class: "fine" }, `Staged multi-season projects & live 1300s weather (${PROVISIONAL_STATUS}).`),
      el("h3", {}, "Wonders"),
      ...wonderRows,
      el("h3", {}, "Live 1300s Forecast & Day/Night"),
      el(
        "p",
        {},
        `Current skies: ${liveWeather} · Omen: ${forecast.spokenHint || forecast.predicted || "Unsettled skies"} (exact future guaranteed: ${forecast.exactFutureGuaranteed ? "yes" : "no"}).`
      ),
      el(
        "p",
        { class: "fine" },
        `Hour ${Math.floor(liveHour)}:00 · Phase: ${dayNight.phase} · Work speed ${Math.round((dayNight.workSpeedMultiplier || 1) * 100)}% · Street lanterns: ${hasStreetLanterns ? "Lit at dusk" : "None built"}.`
      ),
      el("h3", {}, "Ecology"),
      el(
        "p",
        { class: "fine" },
        `Soil fertility: ${ecoSnap?.soilFertility ?? ecoSnap?.soilQuality ?? 100}% · Standing structures: ${blocks.length} · Population: ${Math.round(R.folk || 0)}.`
      ),
      el("div", { class: "acts" }, onBackToHub ? el("button", { type: "button", class: "act", onclick: onBackToHub }, "Back to Realm") : null)
    );
  }

  /* ---------- Section 17: Civic Society & Bounded Magic Sheet ---------- */
  function openCivicSheet() {
    const R = getR();
    const sys = getSys();
    if (!R || !sys) return;
    settlersSheetOpen = false;
    const blocks = getBlocks();
    const standingCivic = [];
    const seenCivic = new Set();
    for (const b of blocks) {
      if (b && CIVIC_BUILDING_LABELS[b.type] && !seenCivic.has(b.type)) {
        seenCivic.add(b.type);
        standingCivic.push(CIVIC_BUILDING_LABELS[b.type]);
      }
    }

    const specialists = sys.education.specialists instanceof Map ? sys.education.specialists.size : 0;
    const cases = Array.isArray(sys.justice.cases) ? sys.justice.cases.length : 0;
    const clergy = sys.religion.clergy instanceof Map ? sys.religion.clergy.size : 0;
    const mages = sys.magic.giftedMages instanceof Map ? sys.magic.giftedMages.size : 0;

    sheet(
      "civic-society",
      "Civic Society & Magic",
      el("p", { class: "fine" }, "Education lives in named specialists; justice names perpetrators; religion obeys Section 7 guardrails; magic uses zero reagents or mana."),
      el(
        "div",
        { class: "fort-stat-grid" },
        el("div", {}, el("small", {}, "Named Specialists"), el("b", {}, String(specialists))),
        el("div", {}, el("small", {}, "Justice Cases"), el("b", {}, String(cases))),
        el("div", {}, el("small", {}, "Appointed Clergy"), el("b", {}, String(clergy))),
        el("div", {}, el("small", {}, "Gifted Mages (0 cost)"), el("b", {}, String(mages)))
      ),
      el("h3", {}, "Standing Civic Institutions"),
      el(
        "p",
        { class: "fine" },
        standingCivic.length
          ? `${standingCivic.join(" · ")} (Tolerance policy: ${sys.religion.tolerancePolicy}).`
          : `None built yet. Build a School, Courthouse, Chapel, or Mage Tower to staff named civic roles (Tolerance policy: ${sys.religion.tolerancePolicy}).`
      ),
      el(
        "div",
        { class: "acts" },
        el(
          "button",
          {
            type: "button",
            class: "act",
            onclick: () => {
              sys.religion.tolerancePolicy = sys.religion.tolerancePolicy === "tolerant" ? "restrictive" : "tolerant";
              C.keep?.();
              openCivicSheet();
            },
          },
          `Policy: ${sys.religion.tolerancePolicy}`
        ),
        onBackToHub ? el("button", { type: "button", class: "act", onclick: onBackToHub }, "Back to Realm") : null
      )
    );
  }

  /* ---------- Section 15: Difficulty & Isolated Dev Sandbox Sheet ---------- */
  function openSandboxSheet() {
    const R = getR();
    const sys = getSys();
    if (!R || !sys) return;
    settlersSheetOpen = false;
    const sb = sys.sandboxSession;
    const st = getStorage();

    const presetButtons = Object.keys(DIFFICULTY_PRESETS).map((key) =>
      el(
        "button",
        {
          type: "button",
          "aria-pressed": String(R.townSettings.preset === key),
          onclick: () => {
            R.townSettings = createTownSettings({ preset: key });
            C.keep?.();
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
      el(
        "div",
        { class: "fort-stat-grid" },
        el("div", {}, el("small", {}, "Sandbox Mode"), el("b", {}, sb.active ? "Active (Isolated)" : "Inactive")),
        el("div", {}, el("small", {}, "Sandbox Gold"), el("b", {}, String(sb.isolatedState.gold))),
        el("div", {}, el("small", {}, "Live Town Gold"), el("b", {}, String(Math.round(R.res?.gold || 0)))),
        el("div", {}, el("small", {}, "Isolated Saves"), el("b", {}, String(sb.isolatedState.savesCount || 0)))
      ),
      el(
        "div",
        { class: "acts" },
        el(
          "button",
          {
            type: "button",
            class: sb.active ? "act no" : "act go",
            onclick: () => {
              if (sb.active) sb.exit();
              else sb.enter();
              toast?.(sb.active ? "Entered isolated Dev Sandbox (live town untouched)." : "Exited Dev Sandbox.", 2800);
              openSandboxSheet();
            },
          },
          sb.active ? "Exit Dev Sandbox" : "Enter Dev Sandbox"
        ),
        el(
          "button",
          {
            type: "button",
            class: "act",
            disabled: !sb.active,
            onclick: () => {
              sb.mutateIsolatedResource("gold", 500);
              const res = sb.saveToStorage(st, SANDBOX_SAVE_NAMESPACE);
              toast?.(
                res.ok
                  ? `Saved isolated sandbox (+500 sandbox gold; live town gold remains ${Math.round(R.res?.gold || 0)}).`
                  : `Sandbox save blocked: ${res.reason}`,
                3200
              );
              openSandboxSheet();
            },
          },
          "Save Isolated (+500g)"
        )
      ),
      el("h3", {}, "Difficulty Preset"),
      el("div", { class: "seg" }, ...presetButtons),
      el("h3", {}, "Accessibility Defaults"),
      el("p", { class: "fine" }, `Icon + color always: ${R.townSettings.accessibility?.iconAndColorAlways ? "On" : "Off"} · Min tap target: ${R.townSettings.accessibility?.minTapTargetPx || 44}px.`),
      el("div", { class: "acts" }, onBackToHub ? el("button", { type: "button", class: "act", onclick: onBackToHub }, "Back to Realm") : null)
    );
  }

  return {
    get systems() {
      return getSys();
    },
    openSettlersSheet,
    openWondersWorldSheet,
    openCivicSheet,
    openSandboxSheet,
  };
}
