/* Section 14 — Live DOM Wiring, Playable Opening Slice & Realm Panels.
   Wires:
   1. Opening founding slice (wagon arrival -> site choice -> unloading ->
      real-time camp construction -> lumber camp -> sawmill -> 3 houses).
   2. Live Town Hall (Development Rating, Unlock Horizon, King Attention,
      Oppressor Regime Dial defaulting to subtle_archetype), Economy
      (Batched Payday & Arrears), and Other Lands / Influence panels.
   3. Non-pausing first-build unlock splash (pausesSimulation: false).
   4. Quick access to Restart / New Town (anew.js).
   All provisional parameters stay labeled PROVISIONAL — NOT JOSEPH-APPROVED. */

import { PROVISIONAL_STATUS, getProvisional } from "./provisional-config.js";
import {
  DevelopmentLedger,
  UnlockRegistry,
  KingAttentionMachine,
  countRealBuildings,
} from "./development-rating.js";
import {
  OppressorRegimeController,
  EXPLICITNESS_LEVELS,
} from "./oppressor-regime.js";
import { DeepEconomyLedger } from "./deep-economy-research.js";
import {
  OtherLandsController,
  POPULATION_OUTLET_TYPES,
} from "./other-lands-influence.js";
import { OPENING_OBJECTIVE_CHAIN } from "./opening-founding.js";
import { createWorldCivicSheets, ensureWorldCivicSystems } from "./fort-world-civic-ui.js";

/* Contract-layer status badges surfaced honestly in UI/audit helpers */
export const LIVE_UI_CONTRACT_STATUS = Object.freeze({
  openingHudDom: "live_dom_wired",
  openingConvoy3DRenderer: "live_3d_rendered",
  townHallEconomyInfluenceDom: "live_dom_wired",
  unlockSplashDom: "live_dom_wired_non_pausing",
  resourceDropdownLayoutFix: "live_css_wired",
  envoyWagon3DRenderer: "contract_layer_not_3d_rendered",
  forestPhysics3DRenderer: "contract_layer_not_3d_rendered",
  workshopRecipeCount: 34,
});

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* Compute live inputs from Realm (C.R) + town blocks for DevelopmentLedger.
   Joseph ruling (2026-12-31): count ONLY real buildings (never walls, roads,
   fences, flora, or decorative props). */
export function snapshotRealmDevelopmentInputs(R, blocks = []) {
  const { buildings, upgrades } = countRealBuildings(blocks);
  const wealth = Math.max(0, Math.round(R?.res?.gold || 0));
  const population = Math.max(0, Math.round(R?.folk || 0));
  return { wealth, population, buildings, upgrades };
}

/* Compute standing buildings + Town Hall level for UnlockRegistry.
   Required buildings count ONLY once they actually stand in the town. */
export function snapshotStandingBuildings(R, blocks = []) {
  const list = Array.isArray(blocks) ? blocks : [];
  const standing = new Set();
  let townHallLevel = 0;
  for (const b of list) {
    if (!b || !b.type) continue;
    standing.add(b.type);
    if (b.type === "townhall") {
      townHallLevel = Math.max(townHallLevel, Math.max(1, Number(b.level) || 1));
    }
  }
  if (R?.opening?.phase === "camp_complete" || R?.opening?.established || list.length > 0) {
    standing.add("camp_hearth");
  }
  return { townHallLevel, standingBuildings: standing };
}

/* Compute opening objective progress from Realm + town blocks */
export function computeOpeningObjectivesState(R, blocks = []) {
  const list = Array.isArray(blocks) ? blocks : [];
  const has = {};
  for (const b of list) {
    has[b.type] = (has[b.type] || 0) + 1;
  }
  const chain = R?.openingObjectives || OPENING_OBJECTIVE_CHAIN;
  return chain.map((step) => {
    if (typeof step.count === "function") {
      const current = step.count(has, R);
      const target = step.n || 1;
      return {
        id: step.id,
        say: step.say,
        done: current >= target,
        current,
        target,
        pieceHint: step.id === "build_three_houses" ? "house" : null,
      };
    }
    const done = Boolean(step.ok ? step.ok(has, R) : false);
    const pieceHint =
      step.id === "place_lumber_camp"
        ? "lumber"
        : step.id === "place_sawmill"
          ? "sawmill"
          : null;
    return {
      id: step.id,
      say: step.say,
      done,
      current: done ? 1 : 0,
      target: 1,
      pieceHint,
    };
  });
}


const HOUSING_TYPES = new Set(["house", "cottage", "townhouse", "roundhouse", "manor", "inn"]);

/* Sync DeepEconomyLedger strictly from real standing houses & real assigned people.
   Zero invented households or workers (Core Law — Priority 2). */
export function syncEconomyFromRealm(R, blocks = []) {
  if (!R || !R.deepEconomy) return null;
  const eco = R.deepEconomy;
  eco.treasuryGold = Math.max(0, Math.round(R.res?.gold || 0));
  const list = Array.isArray(blocks) ? blocks : [];
  const realHouses = list.filter((b) => b && HOUSING_TYPES.has(b.type));
  const houseIds = realHouses.map((h) => `house_${h.id || `${h.x}_${h.y}`}`);
  const houseSet = new Set(houseIds);
  for (const [hid, h] of [...eco.households.entries()]) {
    if (!houseSet.has(hid)) { eco.treasuryGold += Math.max(0, h.gold || 0); eco.households.delete(hid); }
  }
  realHouses.forEach((h, i) => {
    if (!eco.households.has(houseIds[i])) {
      eco.registerHousehold(houseIds[i], { gold: 0, rentPerCycle: getProvisional("economy.rent_per_cycle"), taxRate: getProvisional("economy.household_tax_rate") });
    }
  });
  const assigned = R.assignments && R.assignments.byPerson ? R.assignments.byPerson : new Map();
  for (const pid of [...eco.workers.keys()]) if (!assigned.has(pid) || !houseIds.length) eco.workers.delete(pid);
  if (houseIds.length) {
    for (const [personId, rec] of assigned.entries()) {
      const workplaceId = typeof rec === "string" ? rec : rec?.buildingId;
      const existing = eco.workers.get(personId);
      if (!existing) eco.registerWorker(personId, { householdId: houseIds[0], workplaceId, wagePerCycle: getProvisional("economy.wage_per_cycle") });
      else { existing.workplaceId = workplaceId; if (!eco.households.has(existing.householdId)) existing.householdId = houseIds[0]; }
    }
  }
  return eco;
}

/* Ensure live Section 6/7/9/10 controllers exist on Realm without breaking save schema */
export function ensureRealmLiveSystems(R) {
  if (!R) return null;
  if (!R.devLedger) R.devLedger = new DevelopmentLedger();
  if (!R.unlockRegistry) R.unlockRegistry = new UnlockRegistry();
  if (!R.kingAttention) R.kingAttention = new KingAttentionMachine();
  if (!R.oppressorRegime) R.oppressorRegime = new OppressorRegimeController();
  if (!R.deepEconomy) {
    R.deepEconomy = new DeepEconomyLedger({
      treasuryGold: Math.max(0, Math.round(R.res?.gold || 0)),
      originLedger: R.originLedger || null,
    });
  }
  if (!R.otherLands) R.otherLands = new OtherLandsController();
  return {
    devLedger: R.devLedger,
    unlockRegistry: R.unlockRegistry,
    kingAttention: R.kingAttention,
    oppressorRegime: R.oppressorRegime,
    deepEconomy: R.deepEconomy,
    otherLands: R.otherLands,
  };
}

/* Build a non-pausing first-build unlock splash element */
export function createUnlockSplashController({ doc = document } = {}) {
  let timer = null;
  const shownIds = new Set();

  function getHost() {
    let host = doc.getElementById("fort-unlock-splash");
    if (!host && doc.body) {
      host = doc.createElement("aside");
      host.id = "fort-unlock-splash";
      host.className = "fort-unlock-splash";
      host.setAttribute("role", "status");
      host.setAttribute("aria-live", "polite");
      host.dataset.pausesSimulation = "false";
      host.hidden = true;
      doc.body.appendChild(host);
    }
    return host;
  }

  function show({ id, title, detail, tag = "Unlocked · Simulation Running" } = {}) {
    if (id && shownIds.has(id)) return false;
    if (id) shownIds.add(id);
    const host = getHost();
    if (!host) return false;
    host.dataset.pausesSimulation = "false";
    host.innerHTML =
      `<div class="fort-splash-card">` +
      `<div class="fort-splash-meta"><span>${esc(tag)}</span>` +
      `<button type="button" class="fort-splash-close" aria-label="Dismiss unlock notice">&times;</button></div>` +
      `<strong>${esc(title || "New Milestone Unlocked")}</strong>` +
      `<p>${esc(detail || "")}</p>` +
      `</div>`;
    host.hidden = false;
    host.classList.add("on");
    const btn = host.querySelector(".fort-splash-close");
    if (btn) btn.onclick = () => hide();
    clearTimeout(timer);
    timer = setTimeout(() => hide(), 4800);
    return true;
  }

  function hide() {
    clearTimeout(timer);
    const host = doc.getElementById("fort-unlock-splash");
    if (!host) return;
    host.classList.remove("on");
    host.hidden = true;
  }

  return { show, hide, shownIds };
}

/* Install live DOM wiring into Fort boot */
export function installFortLiveUI({
  C,
  W,
  S,
  me,
  el,
  $,
  sheet,
  toast,
  setMode,
  pickPiece,
  newTown,
  goTo,
  wake,
  onOpeningChange,
  doc = document,
} = {}) {
  if (!C || !C.R) return null;
  let lastRealmRef = C.R;
  const splash = createUnlockSplashController({ doc });
  const worldCivic = createWorldCivicSheets({
    C,
    W,
    S,
    el,
    sheet,
    toast,
    storage: C.storage,
    doc,
    onBackToHub: () => openRealmHubSheet(),
  });
  let openingCollapsed = false;
  let pickClearingMode = false;
  let lastOpeningPhase = C.R.opening?.phase || null;
  let lastUnlockedCount = 0;

  function getR() {
    const cur = C?.R || null;
    if (cur && cur !== lastRealmRef) {
      lastRealmRef = cur;
      openingCollapsed = false;
      pickClearingMode = false;
      lastOpeningPhase = cur.opening?.phase || null;
      lastUnlockedCount = 0;
      splash.shownIds.clear();
    }
    return cur;
  }

  function getSystems() {
    const cur = getR();
    return cur ? ensureRealmLiveSystems(cur) : null;
  }

  function getBlocks() {
    return (W && W.towns && W.towns.joseph) || [];
  }

  function syncDevelopment(reason = "live_tick") {
    const R = getR();
    const systems = getSystems();
    if (!R || !systems) return null;
    const blocks = getBlocks();
    const inputs = snapshotRealmDevelopmentInputs(R, blocks);
    const standingState = snapshotStandingBuildings(R, blocks);
    const update = systems.devLedger.update(inputs, {
      day: Math.floor((R.t || 0) / 60),
      reason,
    });
    const evalRes = systems.unlockRegistry.evaluate(standingState);
    const kingRes = systems.kingAttention.evaluate(update.current.score, {
      day: Math.floor((R.t || 0) / 60),
      influenceCount: systems.otherLands.countAlliedOrHigher(),
    });
    if (evalRes.newlyUnlocked.length > 0 && lastUnlockedCount > 0) {
      const newest = evalRes.unlocked.find((u) => u.id === evalRes.newlyUnlocked[0]) || evalRes.unlocked[evalRes.unlocked.length - 1];
      if (newest) {
        splash.show({
          id: `unlock_${newest.id}`,
          title: `${newest.label} Unlocked`,
          detail: `Town Hall Lv ${standingState.townHallLevel} and standing buildings met. Your town keeps running while you review.`,
        });
      }
    }
    lastUnlockedCount = evalRes.unlocked.length;
    return { inputs, standingState, update, evalRes, kingRes };
  }

  /* Real first-build unlock splash during play — fires on completed build, never pauses simulation */
  function onBuildingCompleted(buildingOrType) {
    const R = getR();
    if (!R) return { triggeredSplash: false };
    const type = typeof buildingOrType === "string" ? buildingOrType : buildingOrType?.type;
    if (!type) return { triggeredSplash: false };
    const NON_BUILDING_TYPES = new Set(["wall", "road", "fence", "palisade", "hedge", "garden", "meadow", "lavender", "reeds", "pond", "moat", "bridge", "stairs", "banner"]);
    if (NON_BUILDING_TYPES.has(type)) {
      syncDevelopment("structure_complete");
      return { triggeredSplash: false };
    }
    const devState = syncDevelopment("build_complete");
    const wcSys = ensureWorldCivicSystems(R);
    const unlockedLabels = (devState?.evalRes?.newlyUnlocked || []).map((id) => {
      const hit = devState?.evalRes?.unlocked?.find((u) => u.id === id);
      return hit ? hit.label : id;
    });
    const gateRes = wcSys.progressionGate.onBuildingCompleted(type, { unlockedBuildings: unlockedLabels });
    if (gateRes.triggeredSplash) {
      const pretty = type.charAt(0).toUpperCase() + type.slice(1).replace(/_/g, " ");
      const unlockNote = unlockedLabels.length ? ` Newly unlocked: ${unlockedLabels.join(", ")}.` : "";
      splash.show({
        id: `first_build_${type}`,
        title: `First ${pretty} Built`,
        detail: `${pretty} now stands in your town.${unlockNote} Simulation continues uninterrupted.`,
        tag: "First Build · Simulation Running",
      });
    }
    renderOpeningHud();
    return gateRes;
  }

  /* ---------- Opening Founding HUD & Interactive Slice ---------- */
  function previewClearingAt(x, y) {
    const R = getR();
    const op = R?.opening;
    if (!op || op.established || op.phase !== "site_selection") return null;
    const evalRes = op.previewCampSite(x, y);
    if (wake) wake(1200);
    toast?.(
      evalRes.valid
        ? `Valid clearing (${evalRes.x}, ${evalRes.y}): ${(evalRes.advantages || []).join(", ")}.`
        : `Blocked (${evalRes.x}, ${evalRes.y}): ${(evalRes.reasons || ["Not a clear flat site."])[0]}`,
      3600
    );
    renderOpeningHud();
    return evalRes;
  }

  function isPickingClearing() {
    const R = getR();
    const op = R?.opening;
    return Boolean(pickClearingMode && op && !op.established && op.phase === "site_selection");
  }

  function renderOpeningHud() {
    const R = getR();
    const host = doc.getElementById("fort-opening-host");
    if (!host || !R) return;
    const op = R.opening;
    if (!op || op.established) {
      host.hidden = true;
      return;
    }

    /* Fire camp-complete splash & persist once when real-time build finishes */
    if (lastOpeningPhase && lastOpeningPhase !== "camp_complete" && op.phase === "camp_complete") {
      pickClearingMode = false;
      onOpeningChange?.();
      C.keep?.();
      splash.show({
        id: "opening_camp_complete",
        title: "Camp Founded",
        detail: "All 9 founding settlers are camped with supplies staged. Next: Lumber Camp -> Sawmill -> Three Houses.",
      });
    }
    lastOpeningPhase = op.phase;

    const summary = op.summary();
    const objs = computeOpeningObjectivesState(R, getBlocks());
    const allDone = objs.every((o) => o.done);
    if (allDone && openingCollapsed) {
      host.hidden = true;
      return;
    }

    host.hidden = false;
    const pct = summary.campBuildPct ?? Math.round((summary.campBuildProgress || 0) * 100);
    const phaseLabels = {
      convoy_arriving: "Refugee Convoy Arriving",
      site_selection: "Choose Validated Clearing",
      wagons_pathing: "Wagons Pathing to Clearing",
      unloading_and_building: `Unloading & Building Camp (${pct}%)`,
      camp_complete: "Camp Founded · Opening Goals",
    };

    const nextObj = objs.find((o) => !o.done);
    const headerBtnLabel = openingCollapsed ? "Expand" : "Hide";

    const wagonsHtml = (summary.wagons || [])
      .map(
        (w) =>
          `<div class="fort-op-wagon"><b>${esc(w.label)}</b><span>${esc(String(w.state || w.status || "").replace(/_/g, " "))}${w.remaining > 0 ? ` (${w.remaining})` : ""}</span></div>`
      )
      .join("");

    const stagingEntries = Object.entries(summary.stagingTotals || {});
    const stagingHtml = stagingEntries.length
      ? `<p class="fort-op-compact">Staging pad: ${stagingEntries.map(([k, v]) => `${esc(k)} ${v}`).join(" · ")}</p>`
      : "";

    const preview = summary.previewSite || summary.selectedSite;
    const siteHtml =
      op.phase === "site_selection" && preview
        ? `<p class="fort-op-compact">${
            preview.valid
              ? `Clearing (${preview.x}, ${preview.y}) valid · ${esc((preview.advantages || []).join(", "))}`
              : `Blocked (${preview.x}, ${preview.y}): ${esc((preview.reasons || ["Invalid"])[0])}`
          }</p>`
        : "";

    const rosterRows = (summary.refugees || [])
      .map(
        (r) =>
          `<li><b>${esc(r.name)}</b> · ${esc(r.species)} · ${esc(r.origin)} · <em>${esc(String(r.assignment || r.state).replace(/_/g, " "))}</em></li>`
      )
      .join("");

    const objsHtml = objs
      .map(
        (o) =>
          `<li class="${o.done ? "done" : ""}">` +
          `<span>${o.done ? "✓" : "○"} ${esc(o.say)} (${o.current}/${o.target})</span>` +
          `${!o.done && o.pieceHint && op.phase === "camp_complete" ? `<button type="button" class="fort-op-mini" data-build-piece="${esc(o.pieceHint)}">Build</button>` : ""}` +
          `</li>`
      )
      .join("");

    let actionBtn = "";
    if (op.phase === "convoy_arriving") {
      actionBtn = `<span class="fort-op-live-note">Wagons arriving in real time…</span>`;
    } else if (op.phase === "site_selection") {
      const canConfirm = !preview || preview.valid;
      actionBtn =
        `<button type="button" class="act${pickClearingMode ? " go" : ""}" data-op-act="pick_map">${pickClearingMode ? "Tap Ground to Preview…" : "Pick Clearing on Map"}</button>` +
        `<button type="button" class="act go" data-op-act="confirm"${canConfirm ? "" : " disabled"}>Found Camp Here</button>`;
    } else if (op.phase === "wagons_pathing") {
      actionBtn = `<span class="fort-op-live-note">Wagons driving to bays in real time…</span>`;
    } else if (op.phase === "unloading_and_building") {
      actionBtn = `<span class="fort-op-live-note">Unloading &amp; building in real time (${summary.campBuildProgressSec || 0}s / ${summary.campBuildRequiredSec || 45}s)…</span>`;
    } else if (nextObj && nextObj.pieceHint) {
      actionBtn = `<button type="button" class="act go" data-build-piece="${esc(nextObj.pieceHint)}">Place ${esc(nextObj.pieceHint)}</button>`;
    }

    host.innerHTML =
      `<div class="fort-op-bar">` +
      `<div class="fort-op-head">` +
      `<strong>${esc(phaseLabels[op.phase] || op.phase)}</strong>` +
      `<button type="button" class="fort-op-toggle" data-op-act="toggle">${headerBtnLabel}</button>` +
      `</div>` +
      (openingCollapsed
        ? `<p class="fort-op-compact">${esc(nextObj ? nextObj.say : "Opening complete — build your fort!")}</p>`
        : `<div class="fort-op-body">` +
          `<div class="fort-op-wagons">${wagonsHtml}</div>` +
          siteHtml +
          stagingHtml +
          (op.phase === "unloading_and_building"
            ? `<div class="fort-op-progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>`
            : "") +
          `<details class="fort-op-roster"><summary>Founding Settlers (${summary.refugees?.length || summary.startingPopulation})</summary><ul>${rosterRows}</ul></details>` +
          `<ul class="fort-op-objs">${objsHtml}</ul>` +
          `<div class="fort-op-actions">${actionBtn}<button type="button" class="act" data-op-act="realm_hub">Realm Panels</button></div>` +
          `</div>`) +
      `</div>`;

    host.querySelectorAll("[data-op-act]").forEach((btn) => {
      btn.onclick = () => {
        const actName = btn.dataset.opAct;
        if (actName === "toggle") {
          openingCollapsed = !openingCollapsed;
          renderOpeningHud();
          return;
        }
        if (actName === "realm_hub") {
          openRealmHubSheet();
          return;
        }
        if (actName === "pick_map") {
          pickClearingMode = !pickClearingMode;
          if (pickClearingMode) {
            setMode?.("look");
            toast?.("Tap any open clearing on your land to preview camp placement.", 3600);
          }
          renderOpeningHud();
          return;
        }
        if (actName === "confirm") {
          const target = op.previewSite || { x: Math.floor(me?.heart?.[0] ?? 2500), y: Math.floor(me?.heart?.[1] ?? 2500) };
          const res = op.confirmCampSite(target.x, target.y);
          if (!res.ok) {
            toast?.(`Site blocked: ${(res.reasons || [res.reason || "Invalid clearing"]).join(" ")}`, 4200);
          } else {
            pickClearingMode = false;
            op.syncAssignments(R.assignments);
            onOpeningChange?.();
            C.keep?.();
            goTo?.(res.site.x + 0.5, res.site.y + 0.5, Math.max(S?.cam?.z || 40, 44), 1.1);
            wake?.(4000);
            toast?.("Clearing confirmed. Wagons are pathing to bays to unload and build camp in real time.", 4000);
          }
          renderOpeningHud();
        }
      };
    });

    host.querySelectorAll("[data-build-piece]").forEach((btn) => {
      btn.onclick = () => {
        const p = btn.dataset.buildPiece;
        if (setMode && pickPiece) {
          setMode("build");
          pickPiece(p);
          toast?.(`Select open ground to place your ${p}.`, 3000);
        }
      };
    });
  }

  /* ---------- Town Hall & Development Sheet ---------- */
  function openTownHallSheet() {
    const R = getR();
    const systems = getSystems();
    if (!R || !systems) return;
    const { inputs, standingState, update, evalRes, kingRes } = syncDevelopment("town_hall_open");
    const decrees = systems.oppressorRegime.getDecreesForStage(kingRes.stageId);
    const catalogView = systems.unlockRegistry.getVisibleCatalog(standingState);

    const dialButtons = EXPLICITNESS_LEVELS.map((lvl) =>
      el(
        "button",
        {
          type: "button",
          "aria-pressed": String(systems.oppressorRegime.explicitness === lvl),
          onclick: () => {
            systems.oppressorRegime.setExplicitness(lvl);
            openTownHallSheet();
          },
        },
        lvl.replace(/_/g, " ")
      )
    );

    const unlockRows = catalogView.items.map((item) => {
      const reqParts = [];
      if (item.requiredTownHallLevel > 0) reqParts.push(`Town Hall Lv ${item.requiredTownHallLevel}`);
      if (item.prerequisites && item.prerequisites.length) reqParts.push(`standing: ${item.prerequisites.join(", ")}`);
      const reqText = reqParts.length ? reqParts.join(" · ") : "Camp founded";
      return el(
        "div",
        { class: "row" },
        el("span", {}, el("b", {}, item.label), el("small", {}, `${item.category} · ${reqText}`)),
        el("span", { class: "n" }, item.standing ? "Standing" : item.unlocked ? "Unlocked" : item.displayState === "next_hint" ? "Next" : "Locked")
      );
    });

    sheet(
      "town-hall-dev",
      "Town Hall & Development",
      el("p", { class: "fine" }, `Town Hall level & standing buildings open stages. Town Rating (${PROVISIONAL_STATUS}) affects traders, gifts, influence & King Attention only.`),
      el(
        "div",
        { class: "fort-stat-grid" },
        el("div", {}, el("small", {}, "Town Hall Level"), el("b", {}, standingState.townHallLevel > 0 ? `Lv ${standingState.townHallLevel}` : "Not Built")),
        el("div", {}, el("small", {}, "Town Rating"), el("b", {}, `${update.current.score} (${update.current.tierLabel || update.current.tier})`)),
        el("div", {}, el("small", {}, "Population"), el("b", {}, String(inputs.population))),
        el("div", {}, el("small", {}, "Real Buildings / Upgrades"), el("b", {}, `${inputs.buildings} / ${inputs.upgrades}`))
      ),
      ...(R.wallDefense ? (() => {
        const wd = R.wallDefense();
        return [
          el("h3", {}, "Wall Enclosure"),
          el("p", { class: "fine" }, wd.definition),
          el("p", {}, wd.feedback),
          wd.gapTiles && wd.gapTiles.length > 0 && !wd.enclosed
            ? el("button", { type: "button", class: "act", onclick: () => { const [gx, gy] = wd.gapTiles[0]; $("#sheet")?.close(); S.select({ x0: gx, y0: gy, w: 1, d: 1 }, 2); goTo?.(gx + 0.5, gy + 0.5, Math.max(S.cam?.z || 36, 36), 1.0); toast?.(`Open wall gap at (${gx}, ${gy}). Close this segment to complete enclosure.`, 4200); } }, `Highlight Wall Gap (${wd.gapTiles.length})`)
            : null,
        ].filter(Boolean);
      })() : []),
      el("h3", {}, "King Attention & Regime Dial"),
      el(
        "p",
        {},
        `Stage: ${kingRes.stageLabel} (${kingRes.triggered ? "Active" : "Unnoticed below Rating " + getProvisional("ratings.king_attention_min_dev")}).`
      ),
      decrees.length
        ? el("p", { class: "fort-decree-box" }, decrees[0].text)
        : el("p", { class: "fine" }, "No royal decree issued yet while unnoticed."),
      el("div", { class: "seg" }, ...dialButtons),
      el("h3", {}, `Unlock Horizon (${catalogView.mode})`),
      ...unlockRows,
      el(
        "div",
        { class: "acts" },
        el("button", { type: "button", class: "act", onclick: () => openEconomySheet() }, "Economy & Payday"),
        el("button", { type: "button", class: "act", onclick: () => openInfluenceSheet() }, "Other Lands")
      )
    );
  }

  /* ---------- Economy & Batched Payday Sheet ---------- */
  function openEconomySheet() {
    const R = getR();
    const systems = getSystems();
    if (!R || !systems) return;
    const eco = syncEconomyFromRealm(R, getBlocks()) || systems.deepEconomy;
    const summary = eco.renderEconomyLegibilitySummary();
    const cadence = getProvisional("economy.payday_interval_days");
    const arrearsPenalty = getProvisional("economy.arrears_morale_penalty");
    const currentDay = Math.floor((R.t || 0) / 60);
    const nextPaydayDay = (eco.lastPaydayDay || 0) + cadence;
    const daysLeft = Math.max(0, nextPaydayDay - currentDay);
    sheet(
      "deep-economy",
      "Economy & Batched Payday",
      el("p", { class: "fine" }, `Automatic payday every ${cadence} game days (next: Day ${nextPaydayDay}, in ${daysLeft}d) · Arrears penalty -${arrearsPenalty} morale (${PROVISIONAL_STATUS}).`),
      el(
        "div",
        { class: "fort-stat-grid" },
        el("div", {}, el("small", {}, "Treasury Gold"), el("b", {}, String(Math.round(summary.treasuryGold || 0)))),
        el("div", {}, el("small", {}, "Circulating Gold"), el("b", {}, String(Math.round(summary.totalCirculatingGold || 0)))),
        el("div", {}, el("small", {}, "Real Households"), el("b", {}, String(summary.householdCount))),
        el("div", {}, el("small", {}, "Assigned Workers / Arrears"), el("b", {}, `${summary.workerCount} / ${summary.workersInArrears}`))
      ),
      ...(R.storageCapStatus ? R.storageCapStatus().map((st) => el("p", { class: "fine", style: "color:var(--warn)" }, st.notice)) : []),
      summary.householdCount === 0
        ? el("p", { class: "fine" }, "No houses standing yet. Households and wage ledgers populate only from real standing homes and assigned workers.")
        : null,
      el(
        "div",
        { class: "acts" },
        el("button", { type: "button", class: "act", onclick: () => openTownHallSheet() }, "Town Hall"),
        el("button", { type: "button", class: "act", onclick: () => openInfluenceSheet() }, "Other Lands")
      )
    );
  }

  function findAvailableEnvoy(ol) {
    const R = getR();
    const busy = ol.getBusyEnvoyIds ? ol.getBusyEnvoyIds() : new Set();
    const candidates = Array.isArray(R?.opening?.refugees) ? R.opening.refugees : [];
    for (const s of candidates) {
      if (s && s.id && s.name && !busy.has(s.id)) return { id: s.id, name: s.name };
    }
    return null;
  }

  /* ---------- Other Lands & Influence Sheet ---------- */
  function openInfluenceSheet() {
    const R = getR();
    const systems = getSystems();
    if (!R || !systems) return;
    const ol = systems.otherLands;
    const currentDay = Math.floor((R.t || 0) / 60);
    const ENVOY_COST_GOLD = getProvisional("influence.envoy_cost_gold");
    const founded = Boolean(R.opening?.established || R.opening?.phase === "camp_complete");
    const activeEnvoys = (ol.inTransit || []).filter(
      (t) => t.type === "trade_envoy" && (t.status === "en_route" || t.status === "returning")
    );
    const rows = [...ol.lands.values()].map((land) => {
      const enRoute = activeEnvoys.find((e) => e.landId === land.id);
      return el(
        "div",
        { class: "row" },
        el(
          "span",
          {},
          el("b", {}, `${land.name} · ${land.rulerName}`),
          el(
            "small",
            {},
            enRoute
              ? `${enRoute.envoy.name} (${enRoute.status === "en_route" ? `arrives Day ${enRoute.arrivalDay}` : `returns Day ${enRoute.returnDay}`})`
              : founded
                ? `Stage: ${land.stage} · Influence ${Math.round(land.influence)} · ${land.travelDays || 3}d each way`
                : "Found the camp before sending envoys."
          )
        ),
        el(
          "button",
          {
            type: "button",
            class: "act",
            disabled: Boolean(enRoute) || !founded,
            onclick: () => {
              const envoy = findAvailableEnvoy(ol);
              if (!envoy) { toast?.("No available named settler to send as envoy.", 3400); return; }
              const res = ol.dispatchTradeEnvoy({
                landId: land.id,
                envoy,
                goldCost: ENVOY_COST_GOLD,
                baseInfluence: getProvisional("influence.envoy_base_influence"),
                store: R.res,
                originLedger: R.originLedger || null,
                assignmentRegistry: R.assignments || null,
                day: currentDay,
              });
              if (!res.ok) {
                toast?.(res.reason === "insufficient_gold" ? `Need ${ENVOY_COST_GOLD} gold to dispatch an envoy.` : `Envoy dispatch blocked: ${res.reason}.`, 3400);
              } else {
                C.keep?.();
                toast?.(`${envoy.name} departed for ${land.name} (${ENVOY_COST_GOLD}g). Arrives Day ${res.transit.arrivalDay}, returns Day ${res.transit.returnDay}.`, 4200);
              }
              openInfluenceSheet();
            },
          },
          enRoute ? "En Route" : `Send Envoy (${ENVOY_COST_GOLD}g)`
        )
      );
    });

    const outletList = Object.values(POPULATION_OUTLET_TYPES)
      .map((o) => o.label)
      .join(" · ");

    sheet(
      "other-lands-influence",
      "Other Lands & Influence",
      el("p", { class: "fine" }, `Computer-AI rulers · lazy-instantiated maps (${PROVISIONAL_STATUS}).`),
      ...rows,
      el("h3", {}, "Non-Lethal Population Outlets"),
      el("p", { class: "fine" }, outletList),
      el(
        "div",
        { class: "acts" },
        el("button", { type: "button", class: "act", onclick: () => openTownHallSheet() }, "Town Hall"),
        el("button", { type: "button", class: "act", onclick: () => openEconomySheet() }, "Economy")
      )
    );
  }

  /* ---------- Realm Hub Sheet (1-tap entry to all Section 14 panels + Restart) ---------- */
  function openRealmHubSheet() {
    sheet(
      "realm-hub",
      "Realm Overview",
      el("p", {}, "Open live Section 14 panels, founding objectives, or start a new town."),
      el(
        "div",
        { class: "acts" },
        el("button", { type: "button", class: "act go", onclick: () => openTownHallSheet() }, "Town Hall & Dev"),
        el("button", { type: "button", class: "act", onclick: () => openEconomySheet() }, "Economy & Payday"),
        el("button", { type: "button", class: "act", onclick: () => openInfluenceSheet() }, "Other Lands & Influence"),
        el("button", { type: "button", class: "act", onclick: () => worldCivic?.openSettlersSheet() }, "Settlers & Portraits"),
        el("button", { type: "button", class: "act", onclick: () => worldCivic?.openWondersWorldSheet() }, "Wonders & World"),
        el("button", { type: "button", class: "act", onclick: () => worldCivic?.openCivicSheet() }, "Civic & Magic"),
        el("button", { type: "button", class: "act", onclick: () => worldCivic?.openSandboxSheet() }, "Difficulty & Sandbox"),
        el(
          "button",
          {
            type: "button",
            class: "act",
            onclick: () => {
              openingCollapsed = false;
              $("#sheet")?.close();
              renderOpeningHud();
            },
          },
          "Opening Objectives"
        ),
        el(
          "button",
          {
            type: "button",
            class: "act no",
            onclick: () => {
              if (typeof newTown === "function") newTown();
            },
          },
          "Start a New Town"
        )
      )
    );
  }

  /* Wire HUD button if present */
  const realmBtn = doc.getElementById("fort-realm-btn");
  if (realmBtn) {
    realmBtn.onclick = () => openRealmHubSheet();
  }

  /* Initial sync + render */
  syncDevelopment("boot");
  renderOpeningHud();

  /* Refresh opening HUD periodically without blocking rAF */
  const refreshTimer = setInterval(() => {
    if (doc.hidden) return;
    renderOpeningHud();
  }, 1500);

  return {
    get systems() {
      return getSystems();
    },
    splash,
    syncDevelopment,
    onBuildingCompleted,
    renderOpeningHud,
    previewClearingAt,
    isPickingClearing,
    openRealmHubSheet,
    openTownHallSheet,
    openEconomySheet,
    openInfluenceSheet,
    openSettlersSheet: () => worldCivic?.openSettlersSheet(),
    openWondersWorldSheet: () => worldCivic?.openWondersWorldSheet(),
    openCivicSheet: () => worldCivic?.openCivicSheet(),
    openSandboxSheet: () => worldCivic?.openSandboxSheet(),
    triggerUnlockSplash: (opts) => splash.show(opts),
    destroy: () => clearInterval(refreshTimer),
  };
}
