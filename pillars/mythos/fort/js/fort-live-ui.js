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
import { createWorldCivicSheets } from "./fort-world-civic-ui.js";

/* Contract-layer status badges surfaced honestly in UI/audit helpers */
export const LIVE_UI_CONTRACT_STATUS = Object.freeze({
  openingHudDom: "live_dom_wired",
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

/* Compute live inputs from Realm (C.R) + town blocks for DevelopmentLedger */
export function snapshotRealmDevelopmentInputs(R, blocks = []) {
  const list = Array.isArray(blocks) ? blocks : [];
  const buildings = list.length;
  const upgrades = list.reduce((sum, b) => sum + Math.max(0, (b.level || 1) - 1), 0);
  const wealth = Math.max(0, Math.round(R?.res?.gold || 0));
  const population = Math.max(0, Math.round(R?.folk || 0));
  return { wealth, population, buildings, upgrades };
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
    R.deepEconomy.registerHousehold("hh_camp_elders", { gold: 12, rentPerCycle: 2, taxRate: 0.1 });
    R.deepEconomy.registerWorker("wrk_camp_feller", {
      householdId: "hh_camp_elders",
      workplaceId: "camp_clearing",
      wagePerCycle: 6,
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
  me,
  el,
  $,
  sheet,
  toast,
  setMode,
  pickPiece,
  newTown,
  doc = document,
} = {}) {
  if (!C || !C.R) return null;
  const R = C.R;
  const systems = ensureRealmLiveSystems(R);
  const splash = createUnlockSplashController({ doc });
  const worldCivic = createWorldCivicSheets({ C, el, sheet, toast, onBackToHub: () => openRealmHubSheet() });
  let openingCollapsed = false;
  let lastUnlockedCount = 0;

  function getBlocks() {
    return (W && W.towns && W.towns.joseph) || [];
  }

  function syncDevelopment(reason = "live_tick") {
    const inputs = snapshotRealmDevelopmentInputs(R, getBlocks());
    const update = systems.devLedger.update(inputs, {
      day: Math.floor((R.t || 0) / 60),
      reason,
    });
    const evalRes = systems.unlockRegistry.evaluate(update.current.score);
    const kingRes = systems.kingAttention.evaluate(update.current.score, {
      day: Math.floor((R.t || 0) / 60),
      influenceCount: systems.otherLands.countAlliedOrHigher(),
    });
    if (evalRes.unlocked.length > lastUnlockedCount && lastUnlockedCount > 0) {
      const newest = evalRes.unlocked[evalRes.unlocked.length - 1];
      splash.show({
        id: `unlock_${newest.id}`,
        title: `${newest.label} Unlocked`,
        detail: `Development Rating reached ${update.current.score}. Your town keeps running while you review.`,
      });
    }
    lastUnlockedCount = evalRes.unlocked.length;
    return { inputs, update, evalRes, kingRes };
  }

  /* ---------- Opening Founding HUD & Interactive Slice ---------- */
  function renderOpeningHud() {
    const host = doc.getElementById("fort-opening-host");
    if (!host) return;
    const op = R.opening;
    if (!op) {
      host.hidden = true;
      return;
    }
    const summary = op.summary();
    const objs = computeOpeningObjectivesState(R, getBlocks());
    const allDone = objs.every((o) => o.done);
    if (allDone && openingCollapsed) {
      host.hidden = true;
      return;
    }

    host.hidden = false;
    const pct = summary.campBuildPct;
    const phaseLabels = {
      convoy_arriving: "Refugee Convoy Arriving",
      site_selection: "Choose Validated Clearing",
      wagons_pathing: "Wagons Moving to Camp",
      unloading_and_building: `Unloading & Building Camp (${pct}%)`,
      camp_complete: "Camp Founded · Opening Goals",
    };

    const nextObj = objs.find((o) => !o.done);
    const headerBtnLabel = openingCollapsed ? "Expand" : "Hide";

    const wagonsHtml = op.wagons
      .map(
        (w) =>
          `<div class="fort-op-wagon"><b>${esc(w.label)}</b><span>${esc(w.state.replaceAll("_", " "))}</span></div>`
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
      actionBtn = `<button type="button" class="act go" data-op-act="arrive">Arrive at Clearing Edge</button>`;
    } else if (op.phase === "site_selection") {
      actionBtn = `<button type="button" class="act go" data-op-act="confirm">Found Camp Here</button>`;
    } else if (op.phase === "wagons_pathing" || op.phase === "unloading_and_building") {
      actionBtn = `<button type="button" class="act go" data-op-act="step_build">Advance Camp Build (+15s)</button>`;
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
          (op.phase === "unloading_and_building"
            ? `<div class="fort-op-progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>`
            : "") +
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
        if (actName === "arrive") {
          op.arriveAtClearingEdge();
          toast?.("Refugee wagons have reached the clearing edge.", 3200);
          renderOpeningHud();
          return;
        }
        if (actName === "confirm") {
          const cx = Math.floor(me?.heart?.[0] ?? 2500);
          const cy = Math.floor(me?.heart?.[1] ?? 2500);
          const res = op.confirmCampSite(cx, cy);
          if (!res.ok) {
            toast?.(`Site blocked: ${res.reason}`, 4200);
          } else {
            toast?.("Camp site confirmed. Wagons heading to the clearing.", 3400);
          }
          renderOpeningHud();
          return;
        }
        if (actName === "step_build") {
          const beforePhase = op.phase;
          op.step(15);
          if (beforePhase !== "camp_complete" && op.phase === "camp_complete") {
            splash.show({
              id: "opening_camp_complete",
              title: "Camp Founded",
              detail: "Lumber Camp is now unlocked. Next: Lumber Camp -> Sawmill -> Three Houses.",
            });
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
          splash.show({
            id: `first_build_${p}`,
            title: `First Build: ${p.charAt(0).toUpperCase() + p.slice(1)}`,
            detail: `Tap open ground to place your ${p}. Simulation continues uninterrupted.`,
          });
        }
      };
    });
  }

  /* ---------- Town Hall & Development Sheet ---------- */
  function openTownHallSheet() {
    const { inputs, update, evalRes, kingRes } = syncDevelopment("town_hall_open");
    const decrees = systems.oppressorRegime.getDecreesForStage(kingRes.stageId);
    const catalogView = systems.unlockRegistry.getVisibleCatalog(update.current.score);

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

    const unlockRows = catalogView.items.map((item) =>
      el(
        "div",
        { class: "row" },
        el("span", {}, el("b", {}, item.label), el("small", {}, `${item.category} · requires Dev ${item.requiredDev}`)),
        el("span", { class: "n" }, item.unlocked ? "Unlocked" : item.displayState === "next_hint" ? "Next" : "Locked")
      )
    );

    sheet(
      "town-hall-dev",
      "Town Hall & Development",
      el("p", { class: "fine" }, `Provisional formula & thresholds (${PROVISIONAL_STATUS}). Strictly non-monotonic.`),
      el(
        "div",
        { class: "fort-stat-grid" },
        el("div", {}, el("small", {}, "Development Score"), el("b", {}, String(update.current.score))),
        el("div", {}, el("small", {}, "Settlement Tier"), el("b", {}, update.current.tierLabel || update.current.tier)),
        el("div", {}, el("small", {}, "Population"), el("b", {}, String(inputs.population))),
        el("div", {}, el("small", {}, "Buildings / Upgrades"), el("b", {}, `${inputs.buildings} / ${inputs.upgrades}`))
      ),
      el("h3", {}, "King Attention & Regime Dial"),
      el(
        "p",
        {},
        `Stage: ${kingRes.label} (${kingRes.triggered ? "Active" : "Unnoticed below Dev " + getProvisional("ratings.king_attention_min_dev")}).`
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
    const eco = systems.deepEconomy;
    const summary = eco.renderEconomyLegibilitySummary();
    const cadence = getProvisional("economy.payday_interval_days");
    const arrearsPenalty = getProvisional("economy.arrears_morale_penalty");

    sheet(
      "deep-economy",
      "Economy & Batched Payday",
      el("p", { class: "fine" }, `Payday every ${cadence} days · Arrears penalty -${arrearsPenalty} morale (${PROVISIONAL_STATUS}).`),
      el(
        "div",
        { class: "fort-stat-grid" },
        el("div", {}, el("small", {}, "Treasury Gold"), el("b", {}, String(Math.round(summary.treasuryGold)))),
        el("div", {}, el("small", {}, "Circulating Gold"), el("b", {}, String(Math.round(summary.totalCirculatingGold)))),
        el("div", {}, el("small", {}, "Households"), el("b", {}, String(summary.householdCount))),
        el("div", {}, el("small", {}, "Workers / Arrears"), el("b", {}, `${summary.workerCount} / ${summary.workersInArrears}`))
      ),
      el(
        "div",
        { class: "acts" },
        el(
          "button",
          {
            type: "button",
            class: "act go",
            onclick: () => {
              const nextDay = (eco.lastPaydayDay || 0) + cadence;
              const res = eco.runBatchedPayday(nextDay);
              toast?.(
                res.ok
                  ? `Payday Day ${nextDay}: paid ${res.wagesPaid}g, arrears ${res.arrearsCount}.`
                  : "Payday not due yet.",
                3600
              );
              openEconomySheet();
            },
          },
          "Run Batched Payday"
        ),
        el("button", { type: "button", class: "act", onclick: () => openTownHallSheet() }, "Town Hall"),
        el("button", { type: "button", class: "act", onclick: () => openInfluenceSheet() }, "Other Lands")
      )
    );
  }

  /* ---------- Other Lands & Influence Sheet ---------- */
  function openInfluenceSheet() {
    const ol = systems.otherLands;
    const rows = [...ol.lands.values()].map((land) =>
      el(
        "div",
        { class: "row" },
        el(
          "span",
          {},
          el("b", {}, `${land.name} · ${land.rulerName}`),
          el("small", {}, `Stage: ${land.stage} · Influence ${Math.round(land.influence)} · Resentment ${Math.round(land.resentment)}`)
        ),
        el(
          "button",
          {
            type: "button",
            class: "act",
            onclick: () => {
              ol.visitLand(land.id, { day: Math.floor((R.t || 0) / 60) });
              ol.applyInfluenceAction(land.id, "trade_dependence", 12, { day: Math.floor((R.t || 0) / 60) });
              toast?.(`Sent trade envoy to ${land.name}.`, 3000);
              openInfluenceSheet();
            },
          },
          "Trade Envoy"
        )
      )
    );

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
    systems,
    splash,
    syncDevelopment,
    renderOpeningHud,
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
