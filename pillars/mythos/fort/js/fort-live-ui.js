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
import { OPENING_OBJECTIVE_CHAIN, wagonDismantleYield } from "./opening-founding.js";
import { breakUp } from "./camp-breaking.js"; import { PARK } from "./camp-raising.js";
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

  function show({ id, title, detail, tag = "Something new" } = {}) {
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
  watchFilm,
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
  let lastMarkup = "";
  let lastOpeningPhase = C.R.opening?.phase || null;
  let lastUnlockedCount = 0;
  /* PR #40: spare wagon choice persisted on op.spareWagonsChoice (survives reload). He may still tap one of them afterwards, and is asked again that once */
  let askedAgain = false;

  function getR() {
    const cur = C?.R || null;
    if (cur && cur !== lastRealmRef) {
      lastRealmRef = cur;
      lastMarkup = "";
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
        detail: `It stands in your town now.${unlockNote}`,
        tag: "The first of its kind",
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
    renderOpeningHud();
    return evalRes;
  }

  function isPickingClearing() {
    const op = getR()?.opening;
    return Boolean(op && !op.established && op.phase === "site_selection");
  }

  function renderOpeningHud() {
    const R = getR(), op = R?.opening;
    const host = doc.getElementById("fort-opening-host");
    if (!host) return;
    if (!op || op.established || op.phase === "camp_complete") {
      if (doc.body?.dataset) delete doc.body.dataset.arrival;
      if (op?.phase === "camp_complete" && lastOpeningPhase && lastOpeningPhase !== op.phase) {
        lastOpeningPhase = op.phase;
        onOpeningChange?.();
        C.count?.();
        C.keep?.();
      }
      /* fort231: wire Neon PR34 dismantleWagon into the HUD (Claude camp
         lane coordinated via ledger). Secondary wagons only; wagon 1 stays
         the caravan cart. Offer stands until dismissed or none remain. */
      const spare = (!op?.established && op?.phase === "camp_complete" && (!op?.spareWagonsChoice || askedAgain))
        ? (op.wagons || []).filter((w) => w.dismantlable && w.state !== "dismantled" && !Object.values(w.manifest || {}).some((q) => q > 0))
        : [];
      if (!spare.length) { host.hidden = true; lastMarkup = ""; return; }
      /* A few words at the foot of the screen, no more: the camp they have just set up is what there is to see. Put away, it comes back when he taps one of them */
      const short = (w) => (w.label || "Wagon").replace(/^.*& /, "").replace(/^./, (c) => c.toUpperCase());
      const markup = '<div class="arrival-caption wagon-offer"><h2 aria-live="polite">' + (spare.length > 1 ? "Two wagons to spare" : "A wagon to spare") + '</h2><p>' + (spare.length > 1 ? "Take one apart for its timber, or keep them." : "Take it apart for its timber, or keep it.") + '</p><span class="arrival-acts">' +
        spare.map((w) => { const y=wagonDismantleYield(w); return '<button type="button" data-op-dismantle="' + w.id + '" aria-label="Take the ' + w.label.toLowerCase() + ' apart"><b>' + short(w) + '</b><small>' + y.logs + ' logs, ' + y.planks + ' planks, ' + y.iron + ' iron</small></button>'; }).join("") +
        '<button type="button" data-op-keep="1"><b>Keep</b></button></span></div>';
      host.hidden = false;
      if (markup === lastMarkup) return;
      lastMarkup = host.innerHTML = markup;
      for (const btn of host.querySelectorAll("[data-op-dismantle]")) {
        btn.onclick = () => {
          /* two of them take it apart where it stands, and what it gives is booked as they lay it down (camp-breaking.js) */
          const res = breakUp(R, btn.dataset.opDismantle);
          toast?.(!res.ok ? res.reason : res.wait > 4 ? "They'll take it apart as soon as the handcart is free." : "Two of them are taking the wagon apart. Its timber is yours as they stack it.", 4200);
          askedAgain = false; if (res.ok) { C.count?.(); C.keep?.(); wake?.(2000); }
          lastMarkup = ""; renderOpeningHud();
        };
      }
      for (const btn of host.querySelectorAll("[data-op-keep]")) {
        btn.onclick = () => { askedAgain = false; if (typeof op.keepSpareWagons === "function") op.keepSpareWagons(); else op.spareWagonsChoice = "kept"; C.keep?.(); lastMarkup = ""; renderOpeningHud(); };
      }
      return;
    }
    const prevPhase = lastOpeningPhase;
    const phase = lastOpeningPhase = op.phase;
    if (prevPhase && prevPhase !== phase) C.keep?.();
    const ps = op.previewSite;
    const picking = phase === "site_selection";
    let title, note, action = "";
    if (phase === "convoy_arriving") {
      title = "Into the valley";
      note = "Nine people fled the king. Three wagons carry all they have.";
    } else if (picking) {
      title = ps?.valid ? "Make camp here?" : "Choose another clearing";
      const reason = ps?.reasons?.[0] || "";
      note = ps?.valid ? ((ps.advantages||[]).some(a => /timber/i.test(a)) ?
        "Timber nearby. Tap the ground to move camp." :
        "Room for three homes. Tap the ground to move camp.")
        : /water/i.test(reason) ? "The ground is wet. Try higher ground."
        : /steep/i.test(reason) ? "Too steep for the wagons. Try flatter ground."
        : /path/i.test(reason) ? "The wagons need a clear path."
        /* fort239: a red footprint must say why. Trees/occupied/room/land
           used to fall through to a generic line that named none of them. */
        : /tree/i.test(reason) ? "Trees stand in the camp. Tap open ground clear of them."
        : /occupied/i.test(reason) ? "Something already stands there. Tap open ground."
        : /expansion|flat/i.test(reason) ? "Not enough flat room for the camp and homes. Try wider ground."
        : /inside your land/i.test(reason) ? "That is outside your land. Choose ground inside it."
        : reason || "Find open ground inside your land.";
      action = '<button type="button" data-op-act="confirm"' + (ps?.valid ? "" : " disabled") + '>Make camp</button>';
    } else if (phase === "wagons_pathing") {
      title = "Into the valley";
      note = "Nine people fled the king. Three wagons carry all they have.";
      const wp = Math.max(0, Math.min(1, (op.elapsedSec - (op.pathStart || 0)) / Math.max(1, op.walk?.total || 20)));
      action = '<progress aria-label="'+title+'" max="100" value="'+Math.round(100*wp)+'"></progress>';
    } else {
      /* fort238: one monotonic fraction over unloading. What is said beside it is what they are at just now, by the plan they work by (camp-raising.js) */
      const unloaded = op.wagons.reduce((n,w)=>n+w.unloadProgress,0)/op.wagons.length;
      const pct = Math.round(100*Math.max(0, Math.min(1, unloaded)));
      const P = op.journey && op.plan, at = op.journey?.unloadTime || 0, all = P ? [0,1,2].flatMap(k => Object.values(P.parts["tent"+k])) : null;
      const now = !P ? (pct < 85 ? 0 : pct < 100 ? 1 : 3) : at < Math.min(...[0,1,2].map(k => P.parts["tent"+k].hole0[0])) ? 0 : at < Math.max(...all.map(q => q[1])) ? 1 : at < P.unloaded ? 2 : 3;
      [title, note] = [["Unloading supplies", "First what the tents are made of."], ["Raising the tents", "A place to sleep before nightfall."], ["Filling the stockpile", "Everything they saved, piece by piece."], ["Lighting the hearth", "Soon we’ll need timber for our homes."]][now];
      action = '<progress aria-label="'+title+'" max="100" value="'+pct+'"></progress>';
    }
    if (doc.body?.dataset && doc.body.dataset.arrival !== phase) doc.body.dataset.arrival = phase;
    if (host.hidden) host.hidden = false;
    /* they come and set up by themselves; he looks on, looks round, or goes on to where they are done */
    if (!picking) action += '<span class="arrival-acts">' + (S?.handsOn ? '<button type="button" data-op-act="follow">Follow along</button>' : "") + '<button type="button" data-op-act="skip">' + (phase === "wagons_pathing" ? "Skip the way" : "Skip ahead") + '</button></span>';
    const markup = '<div class="arrival-caption"><h2 aria-live="polite">'+title+'</h2><p>'+note+'</p>'+action+'</div>';
    // Keep focus and pointer capture intact while the game is running.
    if (markup === lastMarkup) return;
    // The bar moves by itself; the buttons under his thumb are not made anew for it.
    const bare = (m) => m.replace(/ value="\d+"/, ""), bar = host.querySelector?.("progress"), had = lastMarkup; lastMarkup = markup;
    if (bar && bare(had) === bare(markup)) { bar.value = +/ value="(\d+)"/.exec(markup)[1]; return; }
    host.innerHTML = markup;
    for(const btn of host.querySelectorAll("[data-op-act]")) {
      if (btn.dataset.opAct === "skip") { btn.onclick = () => { if (S?.directArrival) S.passing ||= { t: S.time }; else op.hurry(); wake?.(4000); }; continue; }
      if (btn.dataset.opAct === "follow") { btn.onclick = () => { S.handsOn = false; S.returning = 1; wake?.(4000); renderOpeningHud(); }; continue; }
      btn.onclick = () => {
        const at = op.previewSite;
        if (!at?.valid || !isPickingClearing()) return;
        if (op.confirmCampSite(at.x, at.y).ok) {
          op.syncAssignments(R.assignments);
          onOpeningChange?.();
          C.keep?.();
          wake?.(4000);
        }
        renderOpeningHud();
      };
    }
  }

  /* he taps one of the two smaller wagons: what can be done with it comes back. x, y: where, on the land */
  function tapWagon(x, y) {
    const R = getR(), op = R?.opening; if (!op?.journey || op.established || op.phase !== "camp_complete") return false;
    const [cx, cy] = op.campCenter(), i = [1, 2].find((k) => Math.hypot(x - cx - PARK[k].x, y - cy - PARK[k].y) < .42); if (!i || !op.wagons[i] || op.wagons[i].state === "dismantled") return false;
    askedAgain = true; lastMarkup = ""; renderOpeningHud(); return !doc.getElementById("fort-opening-host")?.hidden;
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
          wd.gapTiles && wd.gapTiles.length > 0 && !wd.enclosed && !wd.breachedGates
            ? el("button", { type: "button", class: "act", onclick: () => { const [gx, gy] = wd.gapTiles[0]; $("#sheet")?.close(); S.select({ x0: gx, y0: gy, w: 1, d: 1 }, 2); goTo?.(gx + 0.5, gy + 0.5, Math.max(S.cam?.z || 36, 36), 1.0); toast?.(`Check the wall near (${gx}, ${gy}). The perimeter is open.`, 4200); } }, "Check open wall")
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
      el("p", { class: "fine" }, `Trade envoys carry gold to a neighbouring ruler and return by the same route.`),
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
              $("#sheet")?.close();
              const goal = C.R.goal?.();
              if (goal) C.next?.(goal);
            },
          },
          "Show next task"
        ),
        typeof watchFilm === "function" ? el("button", { type: "button", class: "act", onclick: () => watchFilm() }, "Watch the film") : null,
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
    tapWagon,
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
