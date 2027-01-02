import { trialStore } from "./raid-trial.js";
import { foodShop,foodOrigin } from "./grist.js";
import { metalShop } from "./ironwork.js";
import { watchTimber } from "./woodwatch.js";
import { timberOrigin } from "./milldrive.js";
import { installInspection } from "./inspect.js";
import { sequence } from "./raising.js";
import { storeFor, stockSheet } from "./stores.js";
import { bookButton } from "./plates.js";
import {floorsLabel, floorEditor} from "./floors.js";
/* The Fort: opening, touch, building, and every panel. The world is in world.js, his saves in store.js, the picture in scene.js. */
import { Underway, Detail, LEVELS, LIGHT, TOP, GAP, pixels, levelOf } from "./detail.js"; import { RECIPE, have, take } from "./trades.js"; import { homely, sizable, under, footOf, planOf, plainPlan, coreFor } from "./pieces.js"; import { addOf, told as withWhat } from "./adds.js"; import { Command } from "./army.js"; import { Grips } from "./sizing.js"; import { Faces } from "./faces.js"; import { Sites } from "./sites.js"; import { Haul } from "./haul.js"; import { CROPS, STAGES, STAGE } from "./fields.js"; import { Crops } from "./crops.js"; import { Show, script } from "./show.js"; import { stepsOf, nextStep, lastStep, rank, NAMED, stretch, quarryUpgrade } from "./grades.js"; import { goodsOf, asCost, sum as goodsSum, USE, CALL, WOOD } from "./goods.js"; import { Bazaar } from "./bazaar.js"; import { might } from "./ventures.js"; import { gameSay } from "./wild.js"; import { Townsfolk } from "./townsfolk.js"; import { SIZED, planFoot, readPlan, writePlan, cellsOf, turnPlan, earned, nextEarn, SHAPES, shapeOf, reshape, goodPlan, tidy, only, isWing, isCore, coreOf, YARD } from "./plan.js"; import { costOf, SCRAP, TRAINS, MAKES, facts, unlocks, planned } from "./realm.js"; import { TYPES, isSurface, isBuilding, isWater, plotOf, FOOT, footFor, tilesOf, gives, shows, needsWater, hasAdjacentWater } from "./pieces.js"; import { Menu, forWhat, groundOf, bigSay, rateLine, pinch, dearer, priceTag, said, tugSay, basePriceSay } from "./menu.js";
import { homeland } from "./kingdom-land.js";
import { campaignKey, campaignStore, slotFrom, SLOTS, HOME, migrateCampaign } from "./campaign-store.js";
import { Campaign } from "./campaign.js"; import { camped, campOrigin } from "./camp.js";
import { Scene, Batch, toGeometry, drawnWith } from "./scene.js"; import { Maker } from "./maker.js"; import { NEIGHBORS } from "./neighbors.js";
import { Mine, openVault, shrink, claimTown } from "./store.js"; import * as CARRY from "./carry.js"; import { hours, wound, DAY } from "./hours.js"; import { askAnew, shelf, shelve, shelfRows, bringBack, nameOf, tidyName, NAMELESS } from "./anew.js"; import { Cloud, NEWKEY } from "./cloud.js";
import { newsBadge, townNews } from "./townnews.js";
import { Visit } from "./visit.js"; import { SEASONS, realSeason } from "./sky.js"; import { seasonTint } from "./map.js"; import { seasonAt, nextTurn, chillOf, span, SAID, CUTS } from "./winter.js"; import { CALL as CALL_, RING } from "./skies.js";
import { PLOT, IDX, NAMES } from "./land.js";
import { lineTiles, ringTiles, squareTiles, filledSquareTiles, shapeTilesForPiece } from "./walls.js"; import { Sound } from "./sound.js"; import { heard } from "./hearing.js"; import { Music } from "./music.js"; import { Strip, Voice } from "./warn.js"; import { stateOf, given, craftAt, constructionReport, deliveryLine, say as sayN, Cap } from "./foreman.js"; import * as WONDER from "./wonder.js"; import * as BEACONS from "./beacon.js"; import { worksPage, worksLive, homeCardBlock } from "./ledger.js"; import { loadDetailManifest, getLoadedManifest, detailArtNode, detailData, renderDetailSections, cropEntityId } from "./detailpanel.js";
import { buildingInventoryData, renderBuildingInventory, hasBuildingInventory } from "./building-inventory.js";
import { computeDefenseRating, renderDefenseRatingSheet, isDevMode } from "./defense-rating.js";
import { buildRaidReportData, renderRaidReport, renderEventHistorySheet } from "./raid-report.js";
import { computeTradeView, renderTradeViewSheet, recordTradeHistory } from "./trade-view.js";
import { computeTownCensus, renderTownCensusSheet } from "./census-view.js";
import { computeQueueView, renderQueueViewSheet } from "./queue-view.js";
import { computeCarrierView, renderCarrierViewSheet } from "./carrier-view.js";
import { computeArmyDefenseView, renderArmyDefenseSheet } from "./army-view.js";
import { computeTreasuryView, renderTreasurySheet } from "./treasury-view.js";
import { computeHealthView, renderHealthSheet } from "./health-view.js";
import { computeMoraleView, renderMoraleSheet } from "./morale-view.js";
import { DayNight, sing } from "./daynight.js"; import { after } from "./hours.js";
import { computeRoadsView, renderRoadsSheet } from "./roads-view.js";
import { trackOpening, markClearing, veil } from "./opening-shot.js";
import { KITS, FIGURES } from "./opening-arrival-gl.js";
import { installFortLiveUI } from "./fort-live-ui.js";
const $ = (s) => document.querySelector(s), el = (t, a = {}, ...k) => { const e = document.createElement(t); for (const [n, v] of Object.entries(a)) n === "class" ? e.className = v : n.startsWith("on") ? e[n] = v : v === true ? e.setAttribute(n, "") : v !== false && v != null && e.setAttribute(n, v); e.append(...k.filter((x) => x != null)); return e; };
const icon = (d) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", d); s.append(p); return s; };
const q = new URLSearchParams(location.search), BASE = new URL("../", import.meta.url).href, slot = slotFrom(q), VIEW = "ph.campaign.view."+slot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, plural = (n, w) => `${n.toLocaleString("en-US")} ${w}${n === 1 ? "" : "s"}`;
const guest = window.HubAccess?.role === "fort";
const TEST = q.has("keep"); /* the test browser draws in software: every journey lands at once and a picture is drawn only when asked for */
const cv = $("#view"), body = document.body, Z = { min: .055, max: 96 };
const wall = Date.now() - performance.now(); let D, W, S, L, C, folk, visit, mine, me, cloud, prefs = { hour: 16.2, clock: "slow", season: "summer", real: false, falling: true, wx: "auto", quality: "auto", sound: false, music: null, soundV: .9, musicV: .85 }, mode = "look", piece = "lumber", cat = "Materials", rot = 0, brush = 1, shape = "free", tall = 1, chosen = null, tiles = new Map(), fly = null, vel = [0, 0], busyUntil = 0, liveUI = null;
try { Object.assign(prefs, JSON.parse(localStorage.getItem(VIEW) || "{}")); } catch (_) { /* first visit */ } wound(prefs);
/* the seasons go round with the town's year (winter.js), unless he has chosen one to stay in */ if (prefs.turn === undefined) prefs.turn = !prefs.real && prefs.season === "summer";
const turning = () => (TEST ? q.has("turn") : !!prefs.turn && !SEASONS.includes(q.get("season"))), seasonNow = () => (turning() ? seasonAt(Date.now()) : prefs.real ? realSeason() : prefs.season); let turnIn = 3;
function turnSeason() { if (C.R.hearths) C.R.hearths.turns = turning(); if (!turning()) return; const s = seasonAt(Date.now()); if (S.seasonTo[SEASONS.indexOf(s)] !== 1) { S.setSeason(s); wake(6000); } if (prefs.seen !== s) { if (prefs.seen) { toast(SAID[s], 5200); sound.cue("season"); } prefs.seen = s; keepPrefs(); } }
const sound = new Sound(), music = sound.music = new Music(); const keepPrefs = () => { try { localStorage.setItem(VIEW, JSON.stringify(prefs)); } catch (_) { /* the view is a convenience */ } };
const wake = (ms = 4000) => { busyUntil = Math.max(busyUntil, performance.now() + ms); };

/* ---------- opening ---------- */
async function open() {
  let locks;
  try { locks = navigator.locks; } catch (_) { /* private context */ }
  if (!await claimTown(locks,window)) {
    $("#bootline").textContent = "The Fort is open in another tab. Close it, then retry here to keep your progress together.";
    $("#retry").hidden = false;
    return false;
  }
  const maker = !TEST || q.has("worker") ? new Maker(Math.max(1, Math.min(2, (navigator.hardwareConcurrency || 4) - 2))) : null; const say = (t, k) => { if (t) $("#bootline").textContent = t; if (k !== undefined) { const u = $("#bootbar"); u.style.setProperty("--k", k); u.setAttribute("aria-valuenow", Math.round(k * 100)); } }; say("", .06); let store; try { store = window.localStorage; store.getItem("x"); } catch (_) { const m = new Map(); store = { getItem: (k) => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, v); }, removeItem: k => m.delete(k), temporary: true }; say("This browser blocks saving."); }
  const trial=q.get("raidTrial")==="1" && isDevMode(location,store);
  try { store=campaignStore(store,guest,slot); }
  catch(error){
    // Recovery is read-only. Never turn a bad save into an empty new town.
    say("Cannot open this campaign. Your save is unchanged.");
    const record=store.getItem(campaignKey(guest,slot));
    const menu=el("nav",{id:"campaign-recovery"});
    if(record!==null){
      const href=URL.createObjectURL(new Blob([record],{type:"application/json"}));
      menu.append(el("a",{href,download:"fort-"+slot+"-recovery.json"},"Save original file"));
    }
    for(const id of SLOTS)if(id!==slot)menu.append(el("a",{href:"?campaign="+id},"Open "+id+" campaign"));
    $("#bootline").after(menu);$("#retry").hidden=false;
    return false;
  }
  /* first open on the new foundation: his earlier fort comes with him, original left in place; if it cannot be read it stays for Review earlier fort */
  if(!trial&&!guest&&slot==="home"&&store.revision===0&&store.hasLegacy){try{const o=migrateCampaign(store.legacy(),slot);store.replaceTown(JSON.stringify(o.fort),o.realm);}catch(_){/* preserved untouched */}}
  if(trial)store={...trialStore(store,window.sessionStorage),slot:"trial",active:HOME,temporary:true};
  const vault=trial?null:openVault(store.vaultName);
  if(store.active!==HOME){
    say("Opening the gates…",.3);
    const {openVisit}=await import("./kingdom-visit.js");
    return openVisit({store,vault,maker,prefs,cv,el,say,TEST,season:seasonNow(),turns:turning(),
      bind:active=>{W=active.W;S=active.S;C=active.C;L=W.land;}});
  }
  W=homeland();
  say("Charting the passes…",.5);
  /* the film plays only for a new town; never preload its 9.5-12MB on Load/Continue (fort233) */
  let fresh = false; try { fresh = !!sessionStorage.getItem(VIEW+"-anew"); } catch (_) { /* no matter */ } let back = null; try { back = sessionStorage.getItem(VIEW+"-view"); } catch (_) { /* no matter */ }
  const door = await import("./front-door.js").catch(() => null), straight = !door || door.straight({ test: TEST, door: q.get("door"), at: (!!back && back !== "null")||store.travelling, x: q.has("x"), town: q.get("town"), trial, carried: location.hash.includes(CARRY.MARK) });
  const have = door?.saved(CARRY.here(store)); const first = straight || !(fresh || !have) || TEST && q.get("film") !== "1" ? null : import("./overture.js").then((m) => filmOf(m, store).load()).catch(() => null);
  L = W.land; me = L.plots.find((p) => p.owner === "joseph"); cloud = new Cloud({ storage: store, vault, device: matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 600 ? "phone" : "PC" });
  /* the newest fort first: if his other device has built since, that is the one to open. No answer in five seconds: open what is here */
  let caught = ""; if (cloud.on && !store.travelling) { say("Checking your other device…"); try { const c = await cloud.compare(5000); if (c.who === "theirs") { caught = c.up.fort.by || ""; await cloud.pull(c.up); } } catch (_) { /* the first round after opening says what is wrong */ } }
  // A pull may have changed the active destination since boot. Route
  // through startup again before building home or registering autosave.
  if(store.active!==HOME){location.reload();return false;}
  mine = await Mine.open({ storage: store, vault, plot: { ...me } }); mine.merge(W.sharedJoseph); takeMine(true); /* while the land is made ready, what stands in his town and who lives there is put together beside it */ if (maker) { const near = TEST || q.has("x") ? 0 : 2; for (const l of [near, 2 - near, 1]) for (const b of W.towns.joseph) if (l < 2 || !TEST) for (const key of drawnWith(b, L)) maker.ask("piece", key, l, l === near); for (const n of Object.keys(NEIGHBORS)) maker.ask("crew", n); } say("Growing the woods…", .6); await new Promise((r) => setTimeout(r, 20));
  L.buildTextures(); D = new Detail(prefs.detail); /* in the street everything is drawn afresh in every picture, so it finds a level of its own there, and going down or up again costs no stutter */ D.street = new Detail(prefs.street || { level: Math.max(0, D.level - 2) }); const lv = LEVELS[level()]; S = new Scene(cv, L, { nursery: q.get("look") !== "old", keep: q.has("keep"), shadow: lv.shadow, quality: lv.grass }); S.detail(lv); S.spans = W.spans(); S.wx = TEST ? "dry" : prefs.wx || "auto"; S.heard = (e) => sound.thunder(e.k); S.budget = TEST ? 0 : 9; S.hire(maker); S.warm(); size(); S.setSeason(seasonNow(), true); S.hour = hourNow(); S.weatherOn = prefs.falling; say("Laying out grass and stone…", .74); if (q.get("look") !== "old") await S.scans(new URL("../", import.meta.url).href, level() < 2 ? 256 : 512);
  say("Calling the people in…", .92); let kept = null; try { kept = JSON.parse(sessionStorage.getItem(VIEW+"-view")); sessionStorage.removeItem(VIEW+"-view"); } catch (_) { /* no matter */ } const at = Array.isArray(kept) && kept.every(Number.isFinite) ? kept : q.has("x") && q.has("y") ? [+q.get("x"), +q.get("y"), +(q.get("z") || 30)] : null; if (at) Object.assign(S.cam, { x: at[0], y: at[1], z: clamp(at[2], Z.min, Z.max) }); else if (q.get("town")) { const p = L.plots.find((p) => p.owner === q.get("town")) || me; Object.assign(S.cam, { x: p.heart[0], y: p.heart[1], z: 26 }); } else Object.assign(S.cam, { x: 2500, y: 2500, z: fitZoom() * 1.25 });
  S.view(); if (q.has("hour")) { prefs.clock = "hold"; S.hour = prefs.hour = +q.get("hour"); } if (SEASONS.includes(q.get("season"))) S.setSeason(q.get("season"), true);
  faces = new Faces({ S, el, later: !TEST }); C = new Command({ S, L, W, me, faces, stackAt: stackOf, onWork, el, $, toast, goTo, sheet, storage: store, turns: turning(), chill: chillOf(S.season), test: TEST, wake, sound, trail: (o) => trailTo(o) }); /* the Beacon goes on from stage to stage by itself (wonder.js) */ W.campaign=new Campaign(C.R,store); C.R.wonder.lift = liftBeacon; C.R.wonder.fire = BEACONS.BEACON_AT ? BEACONS.BEACON_AT.fire : BEACONS.LIGHT ? BEACONS.LIGHT.y : C.R.wonder.fire; /* his town's chronicle, as a book (book.js) */ C.R.raidTrial=trial; C.perch = () => voice.perch(); C.R.eventActionReachable = (kind) => voice.isActionReachable(kind); installInspection(C,()=>voice.perch()); C.book = () => import("./book.js").then((m) => m.openBook(C.R, { faces, shoot: (t, l, w, h) => S.photo(t, l, 0, w, h), name: C.R.called ? `${C.R.called}, the Fort of Lord Joseph` : "the Fort of Lord Joseph" })); /* the page of what feeds what (chainmap.js), fetched when he asks for it */ C.chains = () => import("./chainmap.js").then((m) => m.openChains(C.R, { faces, thumb, build: (t) => { $("#sheet").close(); setMode("build"); pickPiece(t); const at = FOOT[t] || isBuilding(t) ? openGround() : null; if (at) planAt(...at); } })); /* walls had no grades before 23 Dec 2026: those that stood were dressed stone, and that is what they are */ if (!C.R.graded) { C.R.graded = true; const old = W.towns.joseph.filter((b) => b.type === "wall" && (b.level || 1) !== 2).map((b) => ({ ...b, level: 2 })); if (old.length) { mine.commit({ up: old }, { silent: true }); takeMine(true); C.R.changed([]); } C.keep(); } S.warm([C.T.man, C.T.beast, C.T.foot]); S.crops = new Crops(S, L, C.R.fields, Batch, toGeometry); C.goalJob = goalJob; C.next = showNext; C.works = worksSheet; C.R.instant = TEST && !q.has("crew"); C.T.sites = sites = new Sites(S, C.R, L, (k, x, y) => C.play(k === "wood" ? "knock" : "set", x, y), !TEST || q.has("worker")); visit = C.visit = new Visit({ C, S, el, $, faces, act, closeX, toast, goTo, choose, setMode, wake, sheet: (...a) => (a.length ? sheet(...a) : $("#sheet").close()) }); folk = C.folk = new Townsfolk({ C, S, el, $, toast, goTo, sheet, choose, icon, wake, busy: () => !!fly, army: (ids) => { setMode("army"); C.pick(ids); } }); C.bazaar = new Bazaar({ C, el, $, act, sheet, toast, faces, go: (w) => { const q = C.T.guests.where(w); if (q) { setMode("look"); goTo(q[0], q[1], Math.max(S.cam.z, innerWidth < 760 ? 62 : 84), 1.6); } }, build: (d) => { setMode("build"); pickPiece(d); const at = openGround(); if (at) planAt(...at); } }); C.redot = () => { miniDirty = true; }; C.onLair = (D) => { if (D) lairCard(); else if ($("#card .trust")) choose(null); }; /* the camp's card follows what happens there */ C.onCamp = () => { if ($("#card .trust") && !$("#card").hidden && !$("#card [data-sure]")) lairCard(); }; C.delve = (b) => { const L = C.R.deep.inside(b); lookIn(b); C.peek.floor(L.floors - 1); peekCard(); }; C.after = () => { folk.frame(); lordFrame(); visit.frame(); if (C.peek.on) { if (C.peek.frame()) wake(600); else wake(900); if (!C.peek.on) return; if (S.cam.z < 24 || mode !== "look") { C.peek.close(); $("#card").hidden = true; } else if (!timberWatch && !C.peek.on.shut && $("#card").hidden) peekCard(); } folk.news(); spinner(); if (grips) grips.place(); { const q = $("#card .trust"), Q = C.R.pact; if (q && Q) { const k = [Math.round(Q.trust), Q.run ? Q.run.st + Math.floor(Date.now() / 3e4) : "", C.R.siege ? 1 : 0, C.R.lair.big, C.R.lair.up].join(); if (q.k === undefined) q.k = k; else if (q.k !== k) C.onCamp(); } } const j = document.querySelector("#card .job"); if (j && chosen && !j.matches(":active")) { const s = stackOf(chosen.x, chosen.y), b = s[s.length - 1], k = Math.floor(performance.now() / 400); if (j.k !== k) { const id = b && jobOf(b) ? b.id : C.R.layAt(chosen.x, chosen.y); if (id && C.R.works[id]) { const n = workCard(id); n.k = k; j.replaceWith(n); } } } }; C.boxes = () => covers().filter(([id,r])=>id!=="#top" && id!=="#pills" && r.height>1).map((b) => b[1]); C.look = lookFromArmy; C.raidReport = raidReportSheet; C.eventHistory = eventHistorySheet; C.defenseRating = defenseRatingSheet; C.carriers = carrierViewSheet; C.tradeView = tradeViewSheet; C.census = censusViewSheet; C.armyView = armyViewSheet; C.drill = () => { /* from the army straight to where soldiers are trained */ const b = ["barracks", "range", "stable"].map((t) => W.towns.joseph.find((q) => q.type === t && !C.R.works[q.id])).find(Boolean); if (!b) { const up = W.towns.joseph.some((q) => q.type === "barracks"); toast(up ? "The barracks is still being built. Soldiers are trained there when it stands." : "Soldiers are trained in a barracks. Build one first.", 4500, up ? "" : "Show me", up ? null : () => showNext({ id: "barracks" })); return; } setMode("look"); goTo(b.x + .5, b.y + 2.5, Math.max(S.cam.z, 30), .8); choose({ x: b.x, y: b.y }); }; C.treasury = treasuryViewSheet; C.healthView = healthViewSheet; C.moraleView = moraleViewSheet; C.roadsView = roadsViewSheet; C.R.voice = voice; if (C.R.savedEvents && C.R.savedEvents.length) voice.restore(C.R.savedEvents); news = C.news = new Strip({ C, $, el, voice, test: TEST, leave: () => { if (stroll) stroll.leave(); }, does: { report: () => raidReportSheet(C.R.lastRaid), see: (w) => { const m = w.go; if (m) goTo(m.x, m.y, Math.max(S.cam.z, 34), 1); }, army: () => { setMode("army"); C.pick(C.R.mine().map((m) => m.id)); }, fire: () => toFire(), fields: () => showNext({ id: "fields" }), wood: () => showNext({ id: "wood" }), camp: () => { const b = W.towns.joseph.find((q) => q.type === "lumber" && !C.R.works[q.id]); if (!b) return showNext({ id: "wood" }); setMode("look"); goTo(b.x + .5, b.y + 1.5, Math.max(S.cam.z, 40), .9); choose({ x: b.x, y: b.y }); } } }); /* the page of the works stays true while it is open */ news.live = () => { refreshInventory(); newsBadge($("#towns"),C.R); const d = $("#sheet"), b = $("#sheet-b"); if (d.open && d.dataset.k === "works" && !(b && b.matches(":active")) && !worksLive(b, C.R, worksOrder)) worksSheet(); }; $("#spin").onclick = spin;
  const op = C.R.opening;
  const arriving = op && !op.established && op.phase !== "camp_complete";
  if (arriving) {
    // Warm the moving cast before the loading artwork recedes. They must
    // not arrive as separate model loads on a slower phone.
    body.dataset.arrival = op.phase;
    const marker = el("canvas", {id:"arrival-site","aria-hidden":"true", hidden:true});
    body.append(marker);
    for (const n of FIGURES) C.T.crew(n);
    for (const n of KITS) C.T.kit(n);
    op.survey();
    const steady = matchMedia("(prefers-reduced-motion: reduce)").matches;
    /* He has seen it before: it goes dark for a moment, and they are there; or, once they are there, the camp is all but done and the fire is being lit. Everything is booked on the way as if he had watched it */
    const passOver = () => { const s = S.passing; if (!s) return 0; const d = (S.time - s.t) / .4; if (d < 1) return Math.max(0, d); if (!s.done) { s.done = true; op.hurry(); S.handsOn = false; S.returning = 0; } if (d > 3) { S.passing = null; return 0; } return Math.max(0, 1 - Math.max(0, d - 1.3) / 1.7); };
    S.directArrival = () => {
      if (!body.dataset.arrival && op.phase !== "camp_complete") return;
      if (op.phase === "camp_complete") {
        const end = trackOpening(S,op,steady); S.directArrival = null; marker.remove();
        if (end && !(TEST && (q.has("x") || q.has("town")))) { const { x, y, z, yaw } = end; if (S.passing || steady) { Object.assign(S.cam, { x, y, z, yaw }); S.view(); } else { fly = { a: { ...S.cam }, b: { x, y, z }, t: 0, d: 3.6 }; vel = [0, 0]; wake(6000); } }
        S.campAt = op.campCenter(); S.dirty = true;
        liveUI?.renderOpeningHud();
        miniDirty = true;
        miniView();
        return;
      }
      if (!(TEST && (q.has("x") || q.has("town")))) {
        fly = null; withHim = false;
        if(op.phase !== "site_selection" && !S.handsOn) vel = [0,0];
        trackOpening(S,op,steady,(C.R.acc||0)*(op.pace||1));
      }
      const choice=op.phase === "site_selection" ? op.previewSite : null;
      markClearing(marker,S,choice,Math.max(veil(op,(C.R.acc||0)*(op.pace||1)),passOver()));
      if (S.hour < 7 || S.hour > 18) { S.hour = 16.5; if (prefs.clock === "slow") prefs.hour = S.hour; }
      S.campAt = op.campCenter(); wake(600);
      liveUI?.renderOpeningHud();
    };
    C.T.draw(C.R, 0);
  }
  wire(); mini(); S.view(); S.frame(0); miniView(); panel(); mine.onChange(panel); syncing(); if (caught && caught !== cloud.device) toast(`Caught up with your ${caught}.`, 3500); arrivals(); opened(); liveUI = installFortLiveUI({ C, W, S, me, el, $, sheet, toast, setMode, pickPiece, newTown, goTo, wake, watchFilm, onOpeningChange: () => { panel(); wake(2000); } }); addEventListener("hashchange", arrivals); if (!straight) { const bt = $("#boot"); body.dataset.door = "1"; await door.enter({ el, boot: bt, here: CARRY.here(store), vault: mine.vault, fresh, film: () => first, settings: doorSettings, anew: newTown, back: (o) => arrive(o, true), begin: () => { delete body.dataset.door; last = 0; } }); delete body.dataset.door; }
  // During a return trip this frame needs a working travel clock. Keep
  // the loading screen and its retry button until the Atlas has loaded.
  {
    const {installAtlas} = await import("./kingdom-atlas.js");
    W.advanceKingdoms = installAtlas({W,C,mine,toast,liveUI,goTo,townSheet,setMode,choose,lookout:()=>{
      if (S.eye || film || stroll || enteringWalk) return null;
      choose(null); setMode("look"); fly=null; withHim=false; trail=null; vel=[0,0];
      const old={clock:prefs.clock,hour:prefs.hour},previous=S.hour,aim=hourAim;
      window.__fort.hold(18.85);
      return ()=>{Object.assign(prefs,old);S.hour=previous;hourAim=aim;S.view();wake(900);};
    }});
  }
  nextFrame=requestAnimationFrame(loop); { const bt = $("#boot"), bl = $("#bootline"); if (bl) bl.textContent = ""; if (bt) { bt.setAttribute("aria-hidden", "true"); bt.classList.add("off"); setTimeout(() => bt.remove(), 700); } } if (!arriving && !at && !q.get("town")) { /* it opens on Lord Joseph, wherever he is */ if (W.campaign.passage && W.campaign.state.home.camera) { Object.assign(S.cam,W.campaign.state.home.camera);S.view(); } else if (S.camp && op?.selectedSite) goHome(); else if (!TEST && C.R.hero) { const H = C.R.hero, z = W.towns.joseph.length ? NEARBY() : 84; Object.assign(S.cam, { x: H.x, y: H.y, z: Math.max(S.cam.z, 9) }); S.view(); toLord(z, 3.4); } else S.camp && !W.towns.joseph.length ? goTo(2504.7, 2502.9, 60, 3.4) : goTo(me.heart[0], me.heart[1], 24, 3);  } if (mine.note) toast(mine.note, 6000); if (mine.caught) toast(`${plural(mine.caught, "change")} of yours ${mine.caught === 1 ? "is" : "are"} now part of the shared world.`, 5000);
  /* the furniture layer, to look at: nobody sees it without asking for it (furnish.js) */ if (q.get("furniture") === "1") { const [I, m] = await Promise.all([import("./inside.js"), import("./furnish.js")]); I.layered(m); }
  if (q.has("bench")) bench();
}
/* put his blocks on the land; rebuilds the tile list */
const over = new Map(); /* tile -> the big building that stands over it */
function takeMine(first) { W.towns.joseph = mine.blocks(); tiles.clear(); over.clear(); for (const b of W.towns.joseph) if (b.foot) for (const [x, y] of tilesOf(b)) over.set(x + "," + y, b); for (const b of W.towns.joseph) { const k = b.x + "," + b.y; tiles.has(k) ? tiles.get(k).push(b) : tiles.set(k, [b]); } for (const s of tiles.values()) if (s.length > 1 && s.some((b) => b.type === "stairs")) s.sort((a, b) => (a.type === "stairs") - (b.type === "stairs")); if (first) W.settle(me); }
const beneath = (x, y) => tiles.get(x + "," + y) || [], stackOf = (x, y) => { const b = over.get(x + "," + y); return b ? [b] : beneath(x, y); };
/* after a step: only the tiles it touched are redrawn */
function settleTiles(list) { takeMine(false); const seen = new Set(); me.feet = new Map(); for (const b of W.towns.joseph) if (b.foot) me.feet.set((b.y - me.y0) * PLOT + b.x - me.x0, b.foot); for (const b of list) for (const [X, Y] of tilesOf(b)) { const k = X + "," + Y; if (seen.has(k)) continue; seen.add(k); const s = stackOf(X, Y), big = over.get(k); if (big) { L.put(X, Y, under(big, X, Y), big.level, big.foot[4], 0, 0, X === big.x && Y === big.y ? 0 : 1); continue; } const v = shows(s); L.put(X, Y, v.type, v.level, v.rot, v.stack, v.steps); } for (const k of seen) { const [x, y] = k.split(",").map(Number); S.touch(x, y); } const B = W.towns.joseph; if (B.length) { let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (const b of B) { x0 = Math.min(x0, b.x); x1 = Math.max(x1, b.x); y0 = Math.min(y0, b.y); y1 = Math.max(y1, b.y); } me.used = [x0, y0, x1, y1]; } else me.used = null; me.heart = W.heart(B, me); me.auto = false; miniDirty = true; if (C) { C.R.changed(list); C.T.also.changed(); C.count(); } liveUI?.renderOpeningHud(); wake(); panel(); }
/* every change is paid for here; taking something down gives half of it back, and an undo gives back all */
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/* what came out of the remains is said once for a whole stroke */
let found = null; function got(o, at) { if (C.R.haul && at && !C.R.instant) { C.R.haul.heap(at.x + .5, at.y + .5, goodsOf(o, at.type)); return; } C.R.refund(o, 1); if (C.R.free) return; if (!found) { found = {}; setTimeout(() => { const t = C.words(found); found = null; if (t) toast(`Saved from the remains: ${t}.`, 2600); }, 260); } for (const r in o) found[r] = (found[r] || 0) + o[r]; }
/* which undo a stretch belongs to: what was laid can be taken back like anything else (undo) */
const undoOf = new Map(), was0 = (b) => { const o = mine.get(b.id); return o && o.type === b.type; };
function step(up, del, o = {}) { const small = !C || o.crewless || o.calm ? () => false : (b) => !!b && C.R.laid(b); if (C && !o.paid) { let cost = C.bill(up, (id) => mine.get(id)); if (o.group || o.some) while (up.length > 1 && C.R.short(cost)) { up.pop(); cost = C.bill(up, (id) => mine.get(id)); } if (up.length && C.lacks(cost)) return false; { const G = {}; for (const b of up) { const g = goodsOf(C.R.toward(b, mine.get(b.id)), b.type, b.level || 1); for (const k in g) G[k] = (G[k] || 0) + g[k]; } const paid = C.R.books.as(up.length && was0(up[0]) ? "better:" + up[0].type : up.length ? "build:" + up[0].type : "", () => C.R.pay(cost, 1, null, G)); if (paid === false) { C.lacks(cost); return false; } } for (const id of del) { const b = mine.get(id); if (b && !small(b)) got(C.R.salvage(C.R.worth(b)), b); } for (const b of up) { const was = mine.get(b.id); if (was && was.type === b.type && !C.R.haul) { const back = C.R.toward(was, b); if (Object.keys(back).length) got(C.R.salvage(back)); } } C.count(); }
  /* walls, fields, lamps and paving are laid by people, a stretch at a time: they are his when they stand (onWork) */ const lays = [...up.filter(small).map((b) => ({ up: b, was: mine.get(b.id) })), ...del.map((id) => mine.get(id)).filter(small).map((was) => ({ was }))]; if (lays.length) { up = up.filter((b) => !small(b)); del = del.filter((id) => !small(mine.get(id))); }
  const touched = [...up, ...del.map((id) => mine.get(id)).filter(Boolean)]; for (const b of up) { const was = mine.get(b.id); if (was) touched.push(was); } /* new, raised or moved buildings go up before his eyes */ const were = new Map(up.map((b) => [b.id, mine.get(b.id)])), jobs = o.crewless || o.calm ? [] : up.filter((b) => { const w = were.get(b.id); return crewed(b) && (!w || w.type !== b.type || (b.level || 1) !== (w.level || 1) || JSON.stringify(b.foot || 0) !== JSON.stringify(w.foot || 0)); }), goes = still() || o.calm || TEST && !window.__fort?.film ? [] : up.filter((b) => { const w = were.get(b.id); if (jobs.includes(b)) return false; return isBuilding(b.type) && !["wall", "tower", "gate", "stairs", "palisade"].includes(b.type) && (!w || w.type !== b.type || w.x !== b.x || w.y !== b.y || (b.level || 1) > (w.level || 1)); }); const back = up.length || del.length ? mine.commit({ up, del }, o) : null; if (o.into && back) { o.into.up.push(...back.up); o.into.del.push(...back.del); }
  if (lays.length) { const U = mine.undoStack, ids = C.R.lay(lays, { join: !!o.group }); let top = back || o.group ? U[U.length - 1] : null; if (!top) U.push(top = { up: [], del: [] }); top.lays = [...(top.lays || []), ...ids]; for (const id of ids) undoOf.set(id, top); mine.redoStack = []; C.keep(); wake(4000); if (!back) { panel(); sound.build("wood", 1); return true; } }
  for (const b of jobs) { const w = were.get(b.id), old = jobOf(b); C.R.job(b, w && !(old && old.k === "up") ? "grow" : "up", { was: w && !(old && old.k === "up") ? old && old.was || w : undefined }); } settleTiles(touched); if (jobs.length) { if (!o.auto) sent(jobs.length); C.keep(); wake(4000); } if (goes.length) { const secs = S.rise(goes, (id) => were.get(id)); wake(secs * 1000 + 7600); if (secs > 1.2) for (let i = 1; i < secs * 3.2; i++) setTimeout(() => sound.build(i % 3 ? "wood" : "stone", 1), i * 310 + (i * 97) % 120); } if (up.length || del.length) { const b = up[0] || touched[0]; b && sound.build(soundOf(b.type), up.length || del.length, !up.length); } if (liveUI && up.length) { for (const b of up) if (!jobs.includes(b)) liveUI.onBuildingCompleted?.(b); } if (navigator.storage && navigator.storage.persist && !step.asked) { step.asked = true; navigator.storage.persist().catch(() => {}); } return true; }

/* ---------- sound ---------- */
const soundOf = (n) => { const T = TYPES[n]; return T.water ? "water" : T.flora || ["hedge", "garden", "meadow", "lavender", "vineyard", "orchard", "reeds", "farm", "haystack"].includes(n) ? "leaf" : ["road", "quarry", "pasture"].includes(n) ? "earth" : ["fence", "palisade", "bridge", "cart", "dock", "stall", "tent", "cottage", "roundhouse", "lumber", "beehive", "banner", "windmill", "house"].includes(n) ? "wood" : "stone"; };
function listen() { if (!sound.on) return; const c = S.cam, R = clamp(260 / c.z, 6, 26); let wet = 0, wood = 0, n = 0; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const x = c.x + i * R / 3, y = c.y + j * R / 3, t = L.name(Math.floor(x), Math.floor(y)); n++; if (t ? TYPES[t].water : L.heightAt(x, y) < -1.15) wet++; if (t ? TYPES[t].flora : L.forestAt(x, y) > .3) wood++; } const R0 = C && C.R, staffed = R0 && new Set((R0.slots || []).map((q) => q.b.id)), living = C && C.T.town.pets || [], where = (p) => p.at || [p.path[0][0] + .5, p.path[0][1] + .5], Q = R0 && !R0.free && R0.traders, sat = Q && c.z > 13 ? Q.list().filter((q) => q.st !== "away" && q.who !== "north").map((q) => C.T.guests && C.T.guests.where(q.who)).filter(Boolean).map((p) => ["camel", p[0], p[1]]) : [];
  const ear = R0 ? heard(R0.w.town(), R0.free ? null : (b) => staffed.has(b.id) || b.type === "beacon" && !!R0.wonder && !!R0.wonder.w && R0.wonder.w.hands > 0, { x: c.x, y: c.y, z: c.z, w: S.w, h: S.h }, S.hour, { dogs: living.filter((p) => p.kind === "dog").map(where), hens: living.filter((p) => p.kind === "hen").map(where), beasts: sat, blaze: C.R.fires && C.R.fires.on ? [C.R.fires.on.x, C.R.fires.on.y, .5 + .5 * C.R.fires.on.heat] : null, carts: C.T.also ? C.T.also.rolling || 0 : 0 }) : { work: [], hums: {} }; sound.hear({ work: ear.work, hums: ear.hums, rain: S.storm.rain, hour: S.hour, season: S.season, zoom: c.z, water: clamp(wet / n * 3.2, 0, 1), woods: clamp(wood / n * 2.2, 0, 1) }); }
/* music and sounds have their own switches; the button shows whether anything is on */
async function hearIt(snd, mus) { const ok = !(snd || mus) || await sound.wake(); if (ok) await sound.turn(snd); music.volume(prefs.musicV); sound.volume(prefs.soundV); if (ok) music.turn(mus, sound.ac); prefs.sound = snd && ok; prefs.music = mus && ok; keepPrefs(); $("#sound").setAttribute("aria-pressed", String(prefs.sound || prefs.music)); if (!ok) toast("This browser won't play sound here."); listen(); score(); }
try { for (const [k, on] of [["pause", false], ["play", true]]) navigator.mediaSession.setActionHandler(k, () => hearIt(!!prefs.sound, on)); } catch (_) { /* no player on this phone's lock screen */ }
/* what is going on, for the music */
let lastBlow = -1e9; function score() { if (!music.on) return; const R = C.R; if (R.siege && R.men.some((m) => m.hit > 0)) lastBlow = R.t; music.hear({ hour: S.hour, winter: S.season[3], scouts: !!R.raid.said, raid: !!R.siege, blow: R.t - lastBlow }); }
function soundSheet() {
  const sw = (on, t, f) => el("button", { type: "button", "aria-pressed": String(on), onclick: f }, `${t} ${on ? "on" : "off"}`), vol = (k, label, f) => el("input", { type: "range", min: 0, max: 100, value: Math.round(prefs[k] * 100), "aria-label": label, oninput: (e) => { prefs[k] = e.target.value / 100; f(prefs[k]); }, onchange: keepPrefs });
  const now = el("p", { id: "nowplaying" }), say = () => { now.textContent = !prefs.music ? "The music is off." : music.deaf ? "This browser can't play the music." : music.title ? `Playing: ${music.title}, by ${music.by}.` : "Quiet between two pieces."; }; music.told = say; say(); const go = async (a, b) => { await hearIt(a, b); soundSheet(); };
  sheet("sound", "Music and sound", el("h3", {}, "Music"), el("div", { class: "seg" }, sw(!!prefs.music, "Music", () => go(prefs.sound, !prefs.music)), el("button", { type: "button", disabled: !prefs.music, onclick: () => { music.skip(); } }, "Play another")), vol("musicV", "Music volume", (v) => music.volume(v)), now, el("h3", {}, "Sounds"), el("div", { class: "seg" }, sw(!!prefs.sound, "Sounds", () => go(!prefs.sound, !!prefs.music))), vol("soundV", "Sound volume", (v) => sound.volume(v)),
    el("p", { class: "fine" }, "Music and sound effects include recordings from the free game 0 A.D., by ", el("a", { href: "http://www.wildfiregames.com/", target: "_blank", rel: "noopener" }, "Wildfire Games"), ", under ", el("a", { href: "http://creativecommons.org/licenses/by-sa/3.0/", target: "_blank", rel: "noopener" }, "CC BY-SA 3.0"), "."));
}

/* ---------- builders ---------- (Joseph, 23 Dec: "building and deconstructing requires a builder to do it"): realm.js keeps the jobs, sites.js shows them */
let sites = null; const crewed = (b) => !!C && !!b && C.R.needsCrew(b), jobOf = (b) => C && b ? C.R.works[b.id] : null;
/* what he hears when he gives the word */
function sent(n, down) { const t = given(C.R, n, down); if (t) toast(t, 3600); }
function takeDown(b) { if (!crewed(b)) { step([], [b.id]); if (C.R.laid(b)) sent(1, true); return; } if (jobOf(b)) return; C.R.job(b, "down"); C.keep(); sent(1, true); wake(3000); }
/* a job is done */
function onWork(e) { const { b } = e; if (e.type === "started") { if (chosen && b.x === chosen.x && b.y === chosen.y) choose(chosen); return; } if (e.tiles) { const ups = e.tiles.flatMap((t) => t.up), dels = e.tiles.flatMap((t) => t.was).filter((w) => !ups.some((u) => u.id === w.id) && mine.get(w.id)).map((w) => w.id); step(ups, dels, { paid: true, calm: true, crewless: true, silent: true, into: undoOf.get(e.id) }); undoOf.delete(e.id); C.count(); } else if (e.k === "down") { const c = C.R.salvage(C.R.worth(b)); step([], [b.id], { paid: true, calm: true, silent: !!C.R.haul }); if (!C.R.haul) got(c); C.count(); } else if (e.k === "move" && e.to) { const n = { ...b, ...e.to, level: b.level }, bad = tilesOf(n).some(([x, y]) => { const o = over.get(x + "," + y) || stackOf(x, y).find((s) => !gives(s.type)); return o && o.id !== b.id; }); if (bad) toast("Something stands where it was going, so your builders put it back.", 5000); step([bad ? b : n], [], { paid: true, calm: true, crewless: true }); C.R.job(bad ? b : n, "up", { moved: 1, hands: C.R.haul ? 0 : e.hands, src: e.yard }); } else { if (!sound.take("done", .5)) sound.build("stone", 3); C.count(); liveUI?.onBuildingCompleted?.(b); } C.keep(); if (chosen) { const g = stackOf(chosen.x, chosen.y).length ? chosen : null; if ($("#card").hidden === false && !plan) choose(g); } panel(); wake(2500); }
/* the card of anything that is being worked on: what has come, what is on its way and what is still missing, how far they are, and who goes first. What it says of them comes from foreman.js, like everything about builders */
function workCard(id) {
  const R = C.R, w = R.works[id], H = R.haul; if (!w) return el("div", { class: "job" }); const need = w.need || {}, report = H && w.need ? constructionReport(R,id,w) : null, st = stateOf(R, id, w), pct = st.pct;
  const phase = craftAt(w,sites?.jobs.get(id)?.job);
  const bar = (v, over) => { const i = el("i"); i.style.setProperty("--w", v + "%"); if (over !== undefined) i.style.setProperty("--o", over + "%"); return i; }, act = (t, f, on, label) => el("button", { type: "button", "aria-pressed": on === undefined ? null : String(!!on), "aria-label": label || null, onclick: () => { f(); C.keep(); const c = document.querySelector("#card .job"); if (c) c.replaceWith(workCard(id)); wake(2000); } }, t);
  // Show the actual destinations of the paid bill. A part in progress
  // stays on the skids until one full unit has been worked into the job.
  const stack=H && w.need ? H.lies(w) : {};
  const mats=sequence(w).filter(g=>need[g]).map(g=>{
    const total=Math.round(need[g]), received=Math.round(w.got[g]||0);
    const here=Math.min(received,Math.ceil((stack[g]||0)-1e-6));
    const moving=report?.materials.find(m=>m.good===g)?.inTransit||0;
    const inbound=Math.min(total-received,Math.round(moving));
    const cells=[received-here,here,inbound,total-received-inbound];
    return el("tr",{},el("th",{scope:"row"},C.goodButton(g,faces.good(g)),el("span",{},CALL[g],el("small",{},total.toLocaleString("en-US")+" needed"))),
      ...cells.map(v=>el("td",{class:v?"":"none"},v?v.toLocaleString("en-US"):"–")));
  });
  const tally=mats.length ? el("table",{class:"site-tally","aria-label":"Paid materials by location"},
    el("thead",{},el("tr",{},...["Material","Built in","On site","On way","At stores"].map(t=>el("th",{scope:"col"},t)))),
    el("tbody",{},...mats)) : null;
  const team=report?.workers;
  const deliveries=report?.deliveries.map(d=>{
    const row=deliveryLine(d);
    return el("li",{},el("strong",{},row.carrier),el("span",{},row.phase),el("small",{},row.cargo));
  })||[];
  const manifest=team?el("section",{class:"site-freight","aria-label":"Crew and deliveries"},
    el("p",{},el("strong",{},"Builders "+team.assigned+" / "+team.required),
      el("span",{},team.walking?"Walking · ~"+team.etaSeconds+"s":team.freeCrew+" free in town")),
    deliveries.length?el("ul",{},...deliveries):null):null;
  /* no more are asked for than there are */ const most = R.free ? 8 : Math.max(1, Math.min(8, R.crew)), n = Math.min(most, Math.max(1, w.men || R.hands(w.T))); const own = [el("p", {class:"foreman"}, el("b", {}, st.line), st.more ? " " + st.more : ""), bar(pct), phase ? el("p", {class:w.wait?"craft":"craft working"}, phase) : null, tally, manifest]; if (w.won) return el("div", { class: "job great", "data-id": id }, ...own, ...beaconActs(id, w)); return el("div", { class: "job", "data-id": id }, ...own, el("div", { class: "lead" }, act(w.pri ? "First in line" : "Do this first", () => { const top = Math.max(0, ...Object.values(R.works).map((o) => o.pri || 0)); w.pri = w.pri ? 0 : top + 1; }, w.pri), act(w.held ? "Go on" : "Set aside", () => { w.held = w.held ? 0 : 1; }, w.held), el("div", { class: "men" }, act("−", () => { w.men = Math.max(1, n - 1); }, undefined, "One builder fewer"), el("span", {}, `${n} ${n === 1 ? "builder" : "builders"}`), act("+", () => { if (n >= most) toast(`You have ${plural(most, "builder")}. ${R.has.workshop ? "A bigger workshop" : "A workshop"} brings more.`, 3600); else w.men = n + 1; }, undefined, "One builder more")), !w.hands || w.eta > 0 || H && ["lay", "pull", "up", "grow"].includes(w.k) && !w.moved ? el("button", { type: "button", class: "no", onclick: () => callOff(R.about(id, w), id) }, w.k === "down" || w.k === "pull" ? "Leave it standing" : w.k === "grow" || w.k === "move" ? "Leave it as it was" : "Call it off") : null));
}
const jobCard = (b) => workCard(b.id);
/* the light that goes round (lantern.js). It is made the first time a finished Beacon stands here, and hears every frame where its fire stands and whether it burns. Without that file it is only reckoned who would be in it (wonder.js) */
let lamp = null, lampAsked = false; function beaconLight() { const Q = C && C.R.wonder; if (!Q || Q.stage() < WONDER.LAST) { if (lamp) lamp.set([]); return; } if (!lampAsked) { lampAsked = true; import("./lantern.js").then(({ Lantern }) => { lamp = S.lantern || new Lantern(L, S); S.lantern = C.R.lantern = lamp; }).catch(() => { /* there is none yet */ }); } if (lamp) lamp.set(Q.lamps()); }
/* ---------- the Beacon ---------- (wonder.js): ten stages, built out of what the town can spare */
function beaconCard(b) {
  const Q = C.R.wonder, w = jobOf(b), n = Q.stage(), at = Math.min(WONDER.LAST, w && w.won ? b.level || 1 : Math.max(1, n)), c = $("#card"), pips = el("div", { class: "pips", "aria-label": `${n} of ${WONDER.LAST} stages stand` }), light = Q.light(); for (let i = 1; i <= WONDER.LAST; i++) pips.append(el("i", { class: i <= n ? "on" : "" }));
  c.replaceChildren(el("div", { class: "r" }, thumb("beacon", Math.max(1, n)), el("div", {}, el("h3", {}, "The Beacon"), el("p", {}, w && w.won ? `Stage ${at} of ${WONDER.LAST}: ${WONDER.STAGES[at].name}` : n >= WONDER.LAST ? "Finished, all ten stages of it" : `Stage ${n} of ${WONDER.LAST} stands`), pips), closeX(() => choose(null))), ...(light ? [el("p", { class: "none beam" }, light)] : []), ...(w ? [workCard(b.id)] : [el("div", { class: "acts own" }, act("Take down", () => razeBeacon(b), "no"))])); c.hidden = false;
}
/* the buttons under its goods. It can't be hurried, moved or sized: it can be stopped, and gone on with */
function beaconActs(id, w) { const R = C.R, b = R.about(id, w), go = (f) => () => { f(); C.keep(); beaconCard(b); wake(2000); }; return [el("p", { class: "fine" }, `${R.wonder.days(w)}. ${R.wonder.count() ? `${plural(R.wonder.count(), "cartload")} have gone into it so far. ` : ""}Your town keeps a third of its stores for itself, and every other building comes first.`), el("div", { class: "acts own" }, act(w.held ? "Go on building" : "Stop the work", go(() => R.wonder.hold(!w.held)), w.held ? "go" : ""), w.k === "up" ? act("Call it off", () => { callOff(b, id); /* an undo would set down a stage nobody has built */ forgetBeacon(b.id); }, "no") : act("Take down", () => razeBeacon(b), "no"))]; }
/* weeks of work are gone in a few minutes: he is told so, and asked */
function razeBeacon(b) { const n = C.R.wonder.stage(); sheet("raze", "Take down the Beacon?", el("p", {}, `${n === 1 ? "One stage stands" : `${Cap(sayN(n))} stages stand`}. ${plural(C.R.wonder.count(), "cartload")} went into them, and only about one stone in twenty can be used again. If you ever want it back, it begins again with the first stage.`), el("div", { class: "acts" }, act("Leave it standing", () => $("#sheet").close(), "go"), act("Take it down", () => { $("#sheet").close(); const w = jobOf(b); let q = b; if (w && w.won) { q = w.was || b; C.R.cancel(b.id); step([q], [], { paid: true, calm: true, crewless: true, silent: true }); } forgetBeacon(b.id); C.R.job(q, "down"); C.R.wonder.loads = 0; C.keep(); sent(1, true); wake(3000); choose(null); }, "no"))); }
/* an undo from this morning must not take weeks of work away */
const forgetBeacon = (id) => { const has = (s) => s.del.includes(id) || s.up.some((q) => q.id === id); mine.undoStack = mine.undoStack.filter((s) => !has(s)); mine.redoStack = mine.redoStack.filter((s) => !has(s)); };
/* the next stage: the same Beacon, one stage higher, as a job of its own */
function liftBeacon(b, l) { forgetBeacon(b.id); step([{ ...b, level: l }], [], { paid: true, silent: true, auto: true }); if (chosen && chosen.x === b.x && chosen.y === b.y) choose({ x: b.x, y: b.y }); }
/* everything that is being worked on, first in line at the top */
const worksOrder = () => (C.R.haul ? C.R.haul.order().filter(([, w]) => !w.load) : Object.entries(C.R.works)); function worksSheet() { const data = computeQueueView(C.R, worksOrder); sheet("works", "Construction queue", act("Inspect hauling",C.haulDetails), ...renderQueueViewSheet(el, faces, data, { go: (b) => { $("#sheet").close(); setMode("look"); goTo(b.x + .5, b.y + .5, Math.max(S.cam.z, 40), .8); choose({ x: b.x, y: b.y }); }, first: (id, w) => { w.pri = Math.max(0, ...Object.values(C.R.works).map((o) => o.pri || 0)) + 1; w.held = 0; C.keep(); worksSheet(); }, hold: (id, w) => { w.held = w.held ? 0 : 1; if (w.held) w.hands = 0; C.keep(); worksSheet(); }, onOpenCarriers: () => carrierViewSheet() })); }
/* he changes his mind: what was brought is carried home, what never left the stores is his at once */
function callOff(b, id = b.id) { const w = C.R.cancel(id), H = C.R.haul; if (!w) return; if (w.tiles) choose(null); else if (w.k === "up" && !w.moved) { if (!H) C.R.refund(C.R.worth(b), 1); step([], [b.id], { paid: true, calm: true }); choose(null); } else if (w.k === "grow" && w.was) { if (!H) C.R.refund(C.R.toward(b, w.was), 1); step([w.was], [], { paid: true, calm: true, crewless: true }); choose({ x: w.was.x, y: w.was.y }); } else choose({ x: b.x, y: b.y }); C.count(); C.keep(); wake(3000); }

/* ---------- building ---------- */
const wallsOf = (x, y) => stackOf(x, y).filter((b) => b.type === "wall").length, HIGHEST = 12;
/* a big building needs all of its ground: his land, nothing on it but grass, crops, paving and plants. not: a building that is moving out of its own way */
/* the building he is sizing: its plan, its corner on the land, its door side, and the one that stands there already, if there is one */
let form = null, sizing = null, grips = null, faces = null, news = null;
/* the block a plan makes: its own tile is the one it had, if that is still part of it */
const formAt = (f, keep) => { const p = readPlan(f.t); let i = keep ? keep.x - f.x0 : -1, j = keep ? keep.y - f.y0 : -1; if (homely(piece)) { if (!p.at(i, j)) [i, j] = cellsOf(f.t)[0]; } else { /* its own tile is the one it has as it comes, counted from the building itself */ const K = coreOf(f.t), g = footFor(piece, f.face) || [0, 0]; i = K.i + g[0]; j = K.j + g[1]; } return { x: f.x0 + i, y: f.y0 + j, rotation: f.face, foot: footOf(piece, f.t, i, j, f.face) }; };
const withForm = (b) => { const f = formAt(form, sizing || moving), n = { ...b, x: f.x, y: f.y, rotation: f.rotation }; delete n.foot; if (f.foot) n.foot = f.foot; return n; };
const tileWet = (x, y) => L.heightAt(x + .5, y + .5) < -.62 || isWater(L.name(x, y)) || stackOf(x, y).some((b) => isWater(b.type));
const submerged = (type,x,y) => !isWater(type) && L.heightAt(x+.5,y+.5)<-.62;
const roomFor = (type, x, y, r, not, foot = footFor(type, r)) => { const T = tilesOf({ x, y, foot }); let why = ""; for (const [X, Y] of T) { if (plotOf([me], X, Y) !== me) return "land"; if (submerged(type,X,Y)) return "water"; const pr = C && C.R.promised(X, Y, not); if (pr) return pr; const o = over.get(X + "," + Y); if (o && o.id !== not) why = o.type; else for (const b of beneath(X, Y)) if (b.id !== not && !gives(b.type)) why = b.type; } if (!why && needsWater(type) && !hasAdjacentWater(T, tileWet)) return "dry"; return why; };
const canStand = (type, x, y) => { if (type === "beacon" && C && C.R.wonder && C.R.wonder.b) return "one"; if (FOOT[type]) return roomFor(type, x, y, rot); if (plotOf([me], x, y) !== me) return "land"; if (submerged(type,x,y)) return "water"; const pr = C && C.R.promised(x, y); if (pr) return pr === "camp" ? pr : "taken"; const s = stackOf(x, y); if (!s.length) return ""; if (type === "wall" && s[0].type === "wall") return wallsOf(x, y) >= HIGHEST ? "high" : ""; if (type === "stairs" && s[0].type === "wall") return s[s.length - 1].type === "stairs" ? "stair" : ""; if (type === "gate" && s.every((b) => b.type === "wall")) return ""; return "taken"; };
const make = (type, x, y, extra = {}) => ({ id: mine.newId(), owner: "joseph", type, x, y, rotation: rot, level: 1, placed_by: "joseph", placed_at: new Date().toISOString(), ...(FOOT[type] ? { foot: footFor(type, rot) } : {}), ...extra });
/* walls from the one that stands here up to a height */
const wallTo = (x, y, h) => { const o = []; for (let k = wallsOf(x, y) + 1; k <= Math.min(h, HIGHEST); k++) o.push(make("wall", x, y, { level: gradeAt(x, y) })); return o; }, gradeAt = (x, y) => { const b = stackOf(x, y).find((b) => b.type === "wall"); return b ? Math.min(4, b.level || 1) : 1; };
function placeAt(x, y, o = {}) {
  if (C?.R?.opening && !C.R.opening.established) { const placed={}; for(const b of W.towns.joseph) placed[b.type]=(placed[b.type]||0)+1; const gate = C.R.opening.canPlaceBuilding(piece, placed); if (!gate.allowed) { if (!o.quiet) toast(gate.reason, 4200); return false; } }
  /* a gate is confirmed on its ghost first, like a building: one stray tap
     used to place and charge it instantly (Joseph fresh play) */
  if ((piece === "gate" || FOOT[piece] || isBuilding(piece) && !TYPES[piece].paint) && !o.sure) { planAt(x, y); return false; } const why = canStand(piece, x, y); if (why) { if (!o.quiet) whyNot(why, x, y); return false; } const n = wallsOf(x, y); const replaceWalls = piece === "gate" ? stackOf(x, y).filter((b) => b.type === "wall").map((b) => b.id) : []; if (!step(piece === "wall" ? wallTo(x, y, Math.max(n + 1, tall)) : [make(piece, x, y)], replaceWalls, o)) return false; if (piece === "gate" && !o.quiet) { const hasRoad = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => stackOf(x + dx, y + dy).some((b) => b.type === "street" || b.type === "plaza")); if (!hasRoad) toast(replaceWalls.length ? "Gate replaced the wall tile. Lay a street through it so wagons and townsfolk pass smoothly." : "Gate placed. Lay a street through it so wagons and townsfolk pass smoothly.", 4600); }
  if (piece === "stairs" && n && !o.quiet) { const u = S.runs.upstair(x, y); hintLine(u && u.to ? `Stairs from level ${n} up to level ${L.stackAt(...u.to)}.` : "Nothing higher beside it yet. Raise the next wall and these stairs will meet it."); } return true;
}
/* ---------- a big building is shown on its ground first, and built when he says so ---------- */
let plan = null, moving = null, held = null;
/* does what he is placing fit here? A piece being moved doesn't stand in its own way */
const fits = (x, y) => { if (form) { const f = formAt(form, sizing || moving), old = sizing || moving; return f.foot || old ? roomFor(piece, f.x, f.y, 0, old && old.id, f.foot || [0, 0, 1, 1, form.face, "1"]) : canStand(piece, f.x, f.y); } if (!moving) return canStand(piece, x, y); if (moving.foot) return roomFor(piece, x, y, rot, moving.id); if (plotOf([me], x, y) !== me) return "land"; const o = stackOf(x, y).filter((b) => b.id !== moving.id); return o.length ? o[0].type : ""; };
/* the round arrow beside the building he is placing. Joseph, 23 Dec: a building turns only while it is being placed; once it stands it has to come down and be built again */
const TURNS = (n) => isBuilding(n) || ["gate", "bridge", "fence"].includes(n);
function spinner() {
  const e = $("#spin"); if (!plan || moving || sizing || !TURNS(piece) || S.cam.z < 5 || $("#sheet").open) { S.setout.turn = null; if (!e.hidden) e.hidden = true; return; } const { x, y } = plan; let f = form ? formAt(form).foot : footFor(piece, rot);
  f = f || [0, 0, 1, 1]; const x0 = x - f[0], y0 = y - f[1], P = [[x0, y0], [x0 + f[2], y0], [x0, y0 + f[3]], [x0 + f[2], y0 + f[3]]].map(([u, v]) => S.project(u, L.heightAt(u, v), v)).sort((a, b) => b[0] - a[0])[0]; let px = clamp(P[0] + 6, 8, S.w - 58), py = P[1] - 38; const low = S.h - 60;
  /* with arrows about, it goes to the nearest place beside the house that none of them is in */
  if (form && grips) { let bd = 1e9; const [cx, cy] = [P[0] + 6, P[1] - 38]; for (const r of [0, 26, 52, 80]) for (let k = 0; k < 12; k++) { const X = clamp(cx + Math.cos(k * .5236) * r, 8, S.w - 58), Y = clamp(cy + Math.sin(k * .5236) * r, 64, low - 4); let near = 1e9; for (const g of grips.list) if (g.xy) near = Math.min(near, Math.hypot(g.xy[0] - X - 25, g.xy[1] - Y - 25)); const v = Math.hypot(X - cx, Y - cy) + Math.max(0, 54 - near) * 20 + (X < cx - 4 ? 12 : 0); if (v < bd) { bd = v; px = X; py = Y; } } } e.hidden = py < 60 || py > low || P[0] < -20; { const [gx, gy] = S.pick(px + 26, py + 26); S.setout.turn = e.hidden ? null : { x: +gx.toFixed(3), y: +gy.toFixed(3), k: clamp(62 / S.cam.z, 1, 2.2), yaw: +S.cam.yaw.toFixed(3) }; } e.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`;
}
function spin() { if (moving || sizing) return; rot = (rot + 1) % 4; if (form) { const o = turnPlan(form.t, plan.x - form.x0, plan.y - form.y0); form = { piece: form.piece || piece, t: o.t, x0: plan.x - o.i, y0: plan.y - o.j, face: rot }; } if (plan) planAt(plan.x, plan.y); else { thumbsFor(); hintLine(); if (hover) hover(); } if (navigator.vibrate) navigator.vibrate(8); }
/* he can't pay: the line on the card that says what is missing shakes its head */
const cannot = (c) => { const no = C.lacks(c), e = no && !still() && $("#card .need"); if (e) e.animate([{ transform: "translateX(-5px)" }, { transform: "translateX(5px)" }, { transform: "none" }], { duration: 110, iterations: 3 }); return no; };
/* a tap on the preview, or the button: build it */
/* led: the goal brought him to this building, so when it is on its way he is back to looking at his town, not left in the menu */ let led = ""; const ledBack = (t) => { if (led === t && !plan) { setMode("look"); wake(1500); } led = ""; };
function buildPlan() { if (!plan || !plan.ok) return; if (moving) { setDown(); return; } const t0 = piece; if (form) { const b = sizing ? withForm(sizing) : withForm(make(piece, plan.x, plan.y)); if (cannot(C.bill([b], (id) => mine.get(id)))) return; const same = sizing && JSON.stringify(b.foot || 0) === JSON.stringify(sizing.foot || 0) && b.x === sizing.x && b.y === sizing.y; const was = sizing; unplan(); if (same) return; if (step([b], []) && navigator.vibrate) navigator.vibrate(18); if (was) choose({ x: b.x, y: b.y }); else ledBack(t0); return; } const p = plan; if (cannot(C.bill([make(piece, p.x, p.y)], () => null))) return; unplan(); if (placeAt(p.x, p.y, { sure: true })) { if (navigator.vibrate) navigator.vibrate(18); ledBack(t0); } }
let hover = null; /* draws the preview under the mouse again */
function move(b) { choose(null); held = { piece, rot }; moving = b; piece = b.type; rot = b.foot ? b.foot[4] : b.rotation || 0; if (homely(b.type) || b.foot && b.foot[5]) form = formOf(b); planAt(b.x, b.y); }
const formOf = (b) => ({ piece: b.type, t: planOf(b), x0: b.x - (b.foot ? b.foot[0] : 0), y0: b.y - (b.foot ? b.foot[1] : 0), face: b.foot ? b.foot[4] : b.rotation || 0 });
/* change the size of one that stands: it is lifted out of the picture while he pulls the new one about, and comes back if he leaves it */
function resize(b) { choose(null); held = { piece, rot }; brush1 = homely(b.type) ? 0 : 1; sizing = b; piece = b.type; rot = b.foot ? b.foot[4] : b.rotation || 0; form = formOf(b); for (const [x, y] of tilesOf(b)) { L.put(x, y, null, 0, 0, 0, 0); S.touch(x, y); } me.feet.delete((b.y - me.y0) * PLOT + b.x - me.x0); planAt(b.x, b.y); }
function setDown() { const b = moving, p = plan; unplan(); if (p.x === b.x && p.y === b.y && p.rot === (b.foot ? b.foot[4] : b.rotation || 0)) return; const n = p.block || { ...b, x: p.x, y: p.y, rotation: p.rot, ...(b.foot ? { foot: footFor(b.type, p.rot) } : {}) }; if (crewed(b)) { C.R.job(b, "move", { to: { type: n.type, x: n.x, y: n.y, rotation: n.rotation, level: n.level || 1, foot: n.foot } }); C.keep(); sent(1); wake(3000); choose({ x: b.x, y: b.y }); return; } if (C.R.laid(b)) { C.R.spent = null; const ids = C.R.lay([{ was: b }, { up: { ...n, id: make(b.type, n.x, n.y).id } }], { src: [b.x + .5, b.y + .5, 0, 1] }), top = { up: [], del: [], lays: ids }; mine.undoStack.push(top); mine.redoStack = []; for (const id of ids) undoOf.set(id, top); C.keep(); sent(1); wake(3000); choose(null); return; } step([n], [], { paid: true }); if (navigator.vibrate) navigator.vibrate(18); choose({ x: n.x, y: n.y }); }
const CAMPED = "Your camp stands there. Build beside it.", inTheWay = (why, x, y) => why === "camp" ? CAMPED : why === "one" ? "There is only ever one Beacon, and yours stands already." : why === "land" ? "Part of it is off your land." : why === "dry" ? "Put it beside water. A pond or moat on your land works too." : `${why === "water" ? "Water" : why === "steep" ? "A cliff" : `A ${(TYPES[why] || TYPES[stackOf(x, y)[0]?.type] || { label: "building" }).label.toLowerCase()}`} is in the way.`;
const shapeWords = (t) => { const p = readPlan(t), C = cellsOf(t), hi = Math.max(...C.map((c) => c[2])); return `${p.w} by ${p.d} tiles, ${floorsLabel(t)}${C.length < p.w * p.d ? ", with wings" : ""}`; };
/* what a thing costs, on the button that pays for it: the stacks his people will carry, and red where he hasn't that many (faces.js) */
const goodsFor = (b, was) => goodsOf(C.R.toward(b, was), b.type, b.level || 1), sumOf = (bs, was) => { const o = {}; for (const b of bs) { const g = goodsFor(b, was(b.id)); for (const k in g) o[k] = (o[k] || 0) + g[k]; } return o; };
const scant = (goods) => { const c = asCost(goods || {}); return (g) => { const r = WOOD.includes(g) ? "wood" : g; return C.R.res[r] < c[r]; }; };
function pay(label, goods, fn, o = {}) {
  if (goods && !o.plus && !C.R.free && !C.R.short(asCost(goods))) goods=C.R.preview(goods);
  return el("button", { type: "button", class: "act go pay" + (o.cls ? " " + o.cls : ""), disabled: !!o.off, onclick: fn }, el("span", {}, label), goods && !C.R.free ? faces.bill(goods, { short: o.plus ? null : scant(goods), plus: o.plus, names: true }) : null); }
/* what he still lacks for what he is placing, and how long it will take, under it for as long as that is so. The menu's clock keeps it true while he waits (menu.js, beat) */
let owes = null; const lackSay = (goods) => { owes = goods ? asCost(goods) : null; const q = pinch(C.R, owes); return el("p", { class: "need", role: "status", hidden: !q }, q ? q.say : ""); }, stillLacks = () => { const e = plan && $("#card .need"); if (!e) return; const q = pinch(C.R, owes), t = q ? q.say : ""; if (e.textContent !== t) { e.textContent = t; e.hidden = !t; } for (const g of document.querySelectorAll("#card .act.go .bill:not(.plus) .g")) { const k = WOOD.includes(g.dataset.g) ? "wood" : g.dataset.g; g.classList.toggle("short", !!owes && !C.R.free && owes[k] > C.R.res[k]); } };
const act = (t, fn, cls = "", off) => el("button", { type: "button", class: "act " + cls, disabled: !!off, onclick: fn }, t), closeX = (fn) => el("button", { type: "button", class: "ib x", "aria-label": "Close", onclick: fn }, icon("M6 6l12 12M18 6L6 18")), TURNED = "M4 12a8 8 0 1 0 2.6-5.9M4 3v4.5h4.5";
/* his shapes: his own house, built in each of them (faces.js). The first is the plain one it starts as */
let floorMode = false;
function floorsOpen(open, next, key) {
  const previous = $("#card .levels");
  const x = previous?.scrollLeft || 0, y = previous?.scrollTop || 0;
  if (next) form={...form,t:next};
  floorMode=open;
  if(grips) grips.part=null;
  planForm();
  settleForm(true);
  const grid=$("#card .levels");
  if(grid) {
    grid.scrollLeft=x; grid.scrollTop=y;
    grid.querySelector(key ? '[data-tile="'+key+'"]' : "button")?.focus({preventScroll:true});
  } else $("#card .pick-floors")?.focus({preventScroll:true});
}
function shapeRow() {
  if (floorMode) return floorEditor(el,piece,form.t,(t,key)=>floorsOpen(true,t,key),()=>floorsOpen(false));
  const edit=el("button",{type:"button",class:"pick-floors",onclick:()=>floorsOpen(true)},
    el("b",{"aria-hidden":"true"},"¹ ² ³"),el("span",{},"Floors"));
  const home = homely(piece), body0 = home ? housePart(form.t) : form.t, now = home ? shapeOf(body0) : "", lv = sizing ? sizing.level || 1 : 1, plain = plainPlan(piece, form.face), only = grips && grips.pieces; const pick = (f) => { if (!f) return; if (grips) grips.part = null; form = f; fresh = true; planForm(); if (only) grips.only(true); settleForm(true); if (navigator.vibrate) navigator.vibrate(9); };
  /* what the arrows bring out of the walls: a wing, or open ground that belongs to it. With one piece picked, that piece becomes it */
  const lay = (v) => () => { const q = grips && grips.part; if (q) { const t = recast(form.t, q[0] - form.x0, q[1] - form.y0, v); if (t) { form = { ...form, t }; brush1 = v; planForm(); settleForm(true); return; } } brush1 = home && brush1 === v ? 0 : v; planForm(); if (navigator.vibrate) navigator.vibrate(9); }, kind = addOf(piece);
  const cost = (t) => (sizing || C.R.free || !t ? null : el("small", {}, priceTag(dearer(C.R, piece, lv, t, plain)))), chip = (k, name, pic, on, fn, t) => el("button", { type: "button", "data-k": k, "aria-pressed": String(on), "aria-label": on && k !== "plain" ? `${name}. Tap again to turn it` : name, onclick: fn }, faces.shape(piece, lv, form.face, pic), el("span", {}, name), cost(t));
  if (!home) return el("div", { class: "shapes adds", role: "group", "aria-label": "What to add" }, edit, chip("wing", kind.wing, "11", brush1 !== YARD, lay(1)), chip("yard", kind.yard, "gg/gg", brush1 === YARD, lay(YARD)), form.t === plain ? null : chip("plain", "As it comes", plain, false, () => { const K = coreOf(form.t); pick({ ...form, t: plain, mid: null, x0: form.x0 + K.i, y0: form.y0 + K.j }); }, plain));
  const highL = ["20/11","01/21","11/02","12/10"].includes(form.t);
  return el("div", { class: "shapes", role: "group", "aria-label": "Shape" }, edit, chip("plain", "Plain", plain, form.t === plain, () => { const p = readPlan(form.t), m = form.mid || [form.x0 + p.w / 2, form.y0 + p.d / 2]; pick({ ...form, t: plain, mid: m, x0: Math.round(m[0] - .5), y0: Math.round(m[1] - .5) }); }, plain), chip("yard", kind.yard, "gg/gg", brush1 === YARD, lay(YARD)), chip("loft","High L","20/11", highL, () => {
    const mid=form.mid||[form.x0+readPlan(form.t).w/2,form.y0+readPlan(form.t).d/2];
    const t=highL ? turnPlan(form.t).t : "20/11";
    pick({...form,t,mid,x0:Math.round(mid[0]-1),y0:Math.round(mid[1]-1)});
  }, "20/11"), ...Object.entries(SHAPES).map(([k, [name, pic]]) => chip(k, name, pic.replace(/1/g, plain), now === k, () => pick(reshape(k, { ...form, t: body0 })), reshape(k, { ...form, t: body0 })?.t)));
}
/* what the arrows add: 0 more of the same wall, 1 a wing, YARD open ground */
let brush1 = 0; const housePart = (t) => tidy(readPlan(only(t, isWing)).rows).t, recast = (t, i, j, v) => { const R = readPlan(t).rows.map((r) => [...r]); if (!R[j] || !R[j][i] || isCore(R[j][i])) return null; R[j][i] = v; const o = writePlan(R); return goodPlan(o, coreFor(piece)) ? o : null; };
/* what this size does that the other didn't, line by line */
const gains = (lv, a, b) => { const A = new Map(facts(piece, lv, a)); return facts(piece, lv, b).filter(([k, v]) => A.get(k) !== v).map(([k, v]) => (A.has(k) ? `${k} ${A.get(k)} → ${v}` : `${k} ${v}`)); };
let fresh = false;
/* after a change: keep all of it in view, and go back to the last one that fitted if this one doesn't. A shape he asked for by name stays, in red, so he can move or turn it */
function settleForm(keep) { if (!plan) return; const f = formAt(form, sizing).foot || [0, 0, 1, 1]; seePlan(form.x0 + f[2] / 2, form.y0 + f[3] / 2, Math.max(f[2], f[3]) + 1.5, 84); if (!keep && !plan.ok && lastGood) { form = lastGood; planForm(); toast("There's no room for that. It went back to the last size that fits.", 3000); } }
/* a home in his hand, or one he is sizing: the preview, its handles, and what this size costs and brings */
function planForm() {
  const old = sizing || moving, f = formAt(form, old), foot = f.foot || [0, 0, 1, 1, form.face], first = !plan, why = fits(f.x, f.y), lv = old ? old.level || 1 : 1, block = old ? withForm(old) : { type: piece, level: 1, x: f.x, y: f.y, foot: f.foot }; body.dataset.plan = sizing ? "size" : "1"; plan = { x: f.x, y: f.y, rot, ok: !why, block: old ? block : null };
  S.ghost({ type: piece, x: f.x, y: f.y, rot: form.face, level: lv, ok: !why, foot: f.foot || planFoot(form.t, 0, 0, form.face), clear: 1 }); S.select({ x0: form.x0, y0: form.y0, w: foot[2], d: foot[3], t: form.t }, why ? 2 : 1, fresh);
  const c = $("#card"), T = TYPES[piece], cells = cellsOf(form.t), P = readPlan(form.t), home = homely(piece), K = coreOf(form.t), hi = Math.max(...cells.map((c) => isCore(c[2]) ? 1 : c[2] === YARD ? 0 : c[2])), was = sizing ? formOf(sizing).t : home ? form.t : plainPlan(piece, form.face), goods = moving ? null : goodsFor(block, old), back = sizing ? goodsOf(C.R.salvage(C.R.toward(sizing, block)), piece, lv) : null, next = nextEarn(form.t, lv), old0 = sizing ? earned(formOf(sizing).t, lv) : [], plus = sizing ? earned(form.t, lv).filter((e) => !old0.includes(e)) : earned(form.t, lv), beds = (t) => facts(piece, lv, t)[0][1], more = home ? [] : gains(lv, was, form.t), has = withWhat(piece, form.t), same = sizing && JSON.stringify(block.foot || 0) === JSON.stringify(sizing.foot || 0), up = goodsSum(goods || {}) > 0, sc = c.querySelector(".shapes")?.scrollLeft || 0, plain = plainPlan(piece, form.face), much = sizing || moving || C.R.free ? 1 : dearer(C.R, piece, lv, form.t, plain), tug = sizing || moving || form.t !== plain ? "" : tugSay(C.R, piece, lv, form.t, brush1); c.dataset.plan = "1";
  c.replaceChildren(el("div", { class: "r" }, el("div", {}, el("h3", {}, moving ? `Move the ${T.label.toLowerCase()}` : T.label, el("small", {}, `${P.w * P.d > 1 ? `${P.w} by ${P.d} tiles` : "1 tile"}${home ? `, ${floorsLabel(form.t)}` : ""}`)), why ? el("p", { class: "bad" }, inTheWay(why, f.x, f.y)) : moving ? el("p", {}, "Moving is free.") : !home ? el("p", { class: "gain" }, more.length ? el("b", {}, more.slice(0, 2).map((s, i) => (i ? s[0].toLowerCase() + s.slice(1) : s)).join(", ")) : has ? `With ${an(has)}.` : `What you add stands around it. ${tug}`.trim(), much > 1.05 ? `${more.length ? "." : ""} ${said(much)} (${basePriceSay(piece)})` : "") : el("p", { class: "gain" }, el("b", {}, was !== form.t ? `Homes for ${beds(was)} → ${beds(form.t)}` : `Homes for ${beds(form.t)}`), plus.length ? `, with ${plus.slice(-2).join(" and ")}.` : next ? `. A bigger one gets ${next}.` : ".", much > 1.05 ? ` ${said(much)} (${basePriceSay(piece)})` : "")), closeX(() => unplan())),
    ...(moving ? [] : [shapeRow(), ...(floorMode ? [] : [cells.length > 1 ? el("div", { class: "how" }, el("p", { class: "hint" }, grips && grips.part ? grips.isCore() ? "Pull anything out of this side, or tap it again to let go." : "Only this part moves. Tap it again to let go." : grips && grips.pieces ? "Pull a wing out anywhere, or tap a part to raise it." : pullSay(home)), el("button", { type: "button", class: "tog", "aria-pressed": String(!!(grips && (grips.pieces || grips.part))), onclick: () => { grips.only(!(grips.pieces || grips.part)); planForm(); } }, "Part by part")) : el("p", { class: "hint" }, `${pullSay(home)} ${tug}`)])]), ...(moving ? [] : [lackSay(up ? goods : null)]),
    el("div", { class: "acts" }, moving ? act("Set it down here", setDown, "go", !!why) : pay(sizing ? same ? "Leave it as it is" : up || !goodsSum(back) ? "Build it" : "Make it smaller" : "Build it here", up ? goods : back, buildPlan, { off: !!why, plus: !up }))); c.hidden = false; { const r = c.querySelector(".shapes"); if (r) { const on = r.querySelector("[aria-pressed=true]"); r.scrollLeft = sc; if (on && (fresh || first)) { const a = on.offsetLeft - r.offsetLeft; if (a < r.scrollLeft + 8 || a + on.offsetWidth > r.scrollLeft + r.clientWidth - 8) r.scrollLeft = a - 60; } } } fresh = false;
  if (!moving) { grips = grips || new Grips({ S, high: (x, y) => L.heightAt(x, y), el, root: body, opts: () => ({ add: brush1, core: coreFor(piece), name: homely(piece) ? "the house" : `the ${TYPES[piece].label.toLowerCase()}` }), change: (g) => { form = { ...form, t: g.t, x0: g.x0, y0: g.y0, mid: null }; planForm(); }, done: () => settleForm() }); grips.show(floorMode ? null : form); } if (!why) lastGood = { ...form };
  if (first) { const n = Math.max(foot[2], foot[3]); seePlan(form.x0 + foot[2] / 2, form.y0 + foot[3] / 2, n + (moving ? 0 : 1.5), moving ? 0 : 84); } wake();
}
const an = (w) => (/^(one|two|three) /.test(w) || /s$/.test(w.split(/,| and /)[0]) ? "" : /^[aeiou]/i.test(w) ? "an " : "a ") + w, pullSay = (home) => brush1 === YARD ? `Pull an arrow to add ${an(addOf(piece).yard.toLowerCase())}.` : home ? "Pull an arrow for size, or the flag for floors." : `Pull an arrow to add ${an(addOf(piece).wing.toLowerCase())}, or the flag to raise it.`;
let lastGood = null;
/* any building can be made bigger before it is built, too */
const grow = () => { const f = plan && footFor(piece, rot) || [0, 0, 1, 1]; if (!plan) return; brush1 = 1; form = { piece, t: plainPlan(piece, rot), x0: plan.x - f[0], y0: plan.y - f[1], face: rot }; const { x, y } = plan; plan = null; planAt(x, y); };
function planAt(x, y) { if (form && form.piece && form.piece !== piece) { form = lastGood = null; brush1 = 0; } if (homely(piece) || form) { if (!form) form = { piece, t: plainPlan(piece), x0: x, y0: y, face: rot }; else if (plan) form = { ...form, mid: null, x0: form.x0 + x - plan.x, y0: form.y0 + y - plan.y }; else if (!moving && !sizing) form = { ...form, x0: x, y0: y }; return planForm(); } const f = footFor(piece, rot) || [0, 0, 1, 1, rot], why = fits(x, y), first = !plan, lv = moving ? moving.level || 1 : 1, goods = moving ? null : goodsFor(make(piece, x, y), null); body.dataset.plan = "1"; plan = { x, y, rot, ok: !why }; S.ghost({ type: piece, x, y, rot, level: lv, ok: !why }); S.select({ x0: x - f[0], y0: y - f[1], w: f[2], d: f[3] }, why ? 2 : 1); const T = TYPES[piece], c = $("#card"); c.dataset.plan = "1"; c.replaceChildren(el("div", { class: "r" }, detailArtNode(el,{type:piece,level:lv,label:T.label,fallbackNode:thumb(piece,lv)}), el("div", {}, el("h3", {}, moving ? `Move the ${T.label.toLowerCase()}` : T.label, el("small", {}, groundOf(piece))), why ? el("p", { class: "bad" }, inTheWay(why, x, y)) : el("p", {}, moving ? "Moving is free. Drag it, or tap another spot." : `${forWhat(piece)} ${bigSay(piece)}`.trim()), !moving && rateLine(piece) ? el("p", { class: "rate" }, rateLine(piece)) : null), closeX(() => unplan())), ...(moving ? [] : [lackSay(goods)]), el("div", { class: "acts" }, ...(moving ? [act("Set it down here", setDown, "go", !!why)] : [...(sizable(piece) ? [act("Make it bigger", grow, "", !!why)] : []), pay("Build it here", goods, buildPlan, { off: !!why })]))); c.hidden = false; if (first) seePlan(x - f[0] + f[2] / 2, y - f[1] + f[3] / 2, Math.max(f[2], f[3])); wake(); }
/* bring the ground he is judging into the open part of the screen, and all of it */
function seePlan(cx, cy, n, near = 0) { const top = Math.max(near ? 120 : 70, news ? news.low : 0), low = innerHeight - 90 - (innerWidth > 760 ? 20 : $("#card").offsetHeight), side = innerWidth < 760 ? near ? 34 : 60 : 0, wide = n * 1.42 + (near ? .3 : 2.5), z = Math.min(Math.max(S.cam.z, near), (innerWidth - side) / wide, (low - top) / (wide * .95 + (near ? .5 : 2))); const k = S.sp, dy = (innerHeight / 2 - (top + low) / 2) / z / k, dx = side / 2 / z; goTo(cx + S.right[0] * dx - S.fwd[0] * dy, cy + S.right[2] * dx - S.fwd[2] * dy, z, .5); }
function unplan() { form = lastGood = null; brush1 = 0; if (!plan) return; floorMode=false; delete body.dataset.plan; plan = null; if (grips) grips.show(null); const lift = sizing; sizing = null; if (lift) settleTiles([lift]); if (moving || lift) { moving = null; ({ piece, rot } = held); } S.ghost(null); S.select(null); const c = $("#card"); delete c.dataset.plan; c.hidden = true; if (menu && mode === "build") menu.back(); wake(); }
const onPlan = (p) => { if (!plan || sizing) return false; const f = form ? formAt(form, moving).foot : footFor(piece, rot) || [0, 0, 1, 1], [x, y] = S.pick(p[0], p[1]); return x >= plan.x - f[0] - .6 && y >= plan.y - f[1] - .6 && x < plan.x - f[0] + f[2] + .6 && y < plan.y - f[1] + f[3] + .6; };
function whyNot(why, x, y) { if (why === "camp") return toast(CAMPED); if (why === "water") return toast("That ground is underwater."); if (why === "one") toast(inTheWay(why)); else if (why === "land") { const p = L.plotAt(x, y); toast(p ? `This is ${p.name}'s land.` : "This is open country, not your land.", 4200, "Go to my land", () => goHome()); } else if (why === "high") toast("Twelve levels is as high as a wall goes."); else if (why === "stair") toast("There are stairs on this wall already. Tap it with Look to turn them or take them off."); else { const t = stackOf(x, y)[0]; toast(`A ${TYPES[t.type].label.toLowerCase()} already stands here. Tap it with Look to change it.`); } }
function removeAt(x, y, o = {}) { const s = stackOf(x, y); if (!s.length) { if (!o.quiet) toast(plotOf([me], x, y) === me ? "Nothing stands here." : "You can only remove pieces on your own land."); return false; } /* weeks of work don't go with one tap */ if (s[s.length - 1].type === "beacon") { if (!o.quiet) { const b = s[s.length - 1], w = jobOf(b); w && w.k === "up" ? choose({ x: b.x, y: b.y }) : razeBeacon(b); } return false; } step([], [s[s.length - 1].id], o); return true; }
/* tiles under the brush */
function brushTiles(x, y) { const n = TYPES[piece].surface && mode === "build" || mode === "remove" ? brush : 1, r = (n - 1) / 2, o = []; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) o.push([x + i, y + j]); return o; }
let stroke = null, shapeAnchor = null;
/* a whole shape: from where the finger came down to where it is now. Tiles that can't take the piece are left out */
function shapeTiles(a, b) { const thin = !!TYPES[piece].link, r = Math.min(70, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]))); const line = shapeTilesForPiece(shape, a, b, thin); const o = new Map(); for (const [x, y] of line) for (const [i, j] of brushTiles(x, y)) if (!o.has(i + "," + j) && !canStand(piece, i, j) && !(piece === "stairs" && stackOf(i, j).length)) o.set(i + "," + j, [i, j]); return { tiles: [...o.values()], say: shape === "line" ? `Line, ${line.length} long` : shape === "ring" ? `Ring, ${2 * r + 1} across` : `Square, ${Math.abs(b[0] - a[0]) + 1} by ${Math.abs(b[1] - a[1]) + 1}` }; }
const activeTilesOf = (up) => [...new Map(up.map((b) => [b.x + "," + b.y, [b.x, b.y]])).values()];
function shapeTo(b) { const st = stroke; if (st.b && st.b[0] === b[0] && st.b[1] === b[1]) return; st.b = b; const f = shapeTiles(st.a, b), up = laidOn(f.tiles), active = activeTilesOf(up); st.tiles = active; st.say = f.say; S.ghost(active.length ? { type: piece, tiles: active, rot, level: 1, height: tall, ok: true } : null); hintLine(active.length ? `${f.say} (${plural(active.length, "tile")}). Lift your finger to build it.` : "There is no room for it here.", talOf(up)); wake(); }
/* the pieces a drawn line or square comes to, and what all of them cost together */
const laidOn = (T) => T.flatMap(([x, y]) => piece === "wall" ? wallTo(x, y, tall) : [make(piece, x, y)]), talOf = (up) => up.length ? { n: up.length, goods: goodsOf(C.bill(up, () => null), piece, 1) } : null;
/* what he has just drawn stays lit on the ground for a moment: the ground it stands on is only pegged out until somebody comes with a load */
let lit = 0; function light(tiles) { clearTimeout(lit); if (!tiles.length || C.R.instant || !C.R.haul) return; S.ghost({ type: piece, tiles, rot, level: 1, height: tall, ok: true }); lit = setTimeout(() => { if (!stroke && !plan) { S.ghost(null); wake(); } }, 5000); }
function commitBulk(up, tileList) {
  S.ghost(null);
  if (!up.length) { hintLine(); return; }
  const all = up.length;
  if (!step(up, [], { some: true })) { hintLine(); return; }
  light(up.map((b) => [b.x, b.y]));
  if (up.length < all) { hintLine(`${plural(up.length, "piece")} marked out. That's as far as your stores went.`, null, true); return; }
  if (navigator.vibrate) navigator.vibrate(12);
  hintLine(`${plural(tileList.length, "tile")} marked out. Your people will build ${tileList.length > 1 ? "them" : "it"}, stretch by stretch.`, null, true);
}
function confirmBulkBuild(up, tileList, sayLabel = "") {
  if (!up.length) { S.ghost(null); hintLine(); return; }
  const active = activeTilesOf(up), bill = C.bill(up, () => null), total = C.words(bill);
  if (C.R.free || !total || active.length <= 1) { commitBulk(up, active); return; }
  const lack = C.R.lack(bill), T = TYPES[piece], c = $("#card"), blocksNote = up.length !== active.length ? ` (${plural(up.length, "block")})` : "";
  fieldLive = null;
  S.ghost({ type: piece, tiles: active, rot, level: 1, height: tall, ok: true });
  const cancel = () => { c.hidden = true; S.ghost(null); hintLine(); wake(); };
  c.replaceChildren(
    el("div", { class: "r", "data-sure": "1" },
      el("div", {},
        el("h3", {}, `Build ${plural(active.length, "tile")}${blocksNote} of ${T.label.toLowerCase()}?`),
        el("p", {}, `${sayLabel ? sayLabel + ". " : ""}Total cost: ${total}.${lack ? ` Short by ${lack} — builds only what your stores cover.` : ""}`)),
      closeX(cancel)),
    el("div", { class: "acts own" },
      act("Build them", () => { c.hidden = true; commitBulk(up, active); }, "go"),
      act("Cancel", cancel, "no")));
  c.hidden = false; c.scrollTop=0; wake(1500);
}
function layShape() { const st = stroke, tileList = st.tiles || [], up = laidOn(tileList); confirmBulkBuild(up, tileList, st.say || ""); }
/* the first Remove tap or brush stroke of a visit asks; nothing is removed by asking */
function brushAsk(top) { confirmRemove("Remove with the brush?", top, "Yes, remove as I go", () => { removeOk = true; $("#card").hidden = true; toast("The brush removes as you tap or drag now, for this visit.", 3600); }, () => { $("#card").hidden = true; }, `Nothing has been removed yet. The brush would start on the ${TYPES[top.type].label.toLowerCase()} here and take what it touches; this asks once a visit, then the brush works as before.`); }
function strokeTo(x, y) { const st = stroke; const go = (a, b) => { if (st.dry) return; if (mode === "remove" && !removeOk) { if (st.asked) return; for (const [i, j] of brushTiles(a, b)) { const q = stackOf(i, j), top = q[q.length - 1]; if (top) { st.asked = true; brushAsk(top); return; } } return; } const up = [], del = [], added = []; for (const [i, j] of brushTiles(a, b)) { const k = i + "," + j; if (st.done.has(k)) continue; st.done.add(k); if (mode === "remove") { const s = stackOf(i, j); const top = s[s.length - 1]; if (top && crewed(top)) { if (!jobOf(top)) takeDown(top); } else if (top) del.push(top.id); } else if (!canStand(piece, i, j)) { if (piece === "wall") { up.push(...wallTo(i, j, tall)); added.push([i, j]); } else if (piece !== "stairs" || !stackOf(i, j).length) { up.push(make(piece, i, j)); added.push([i, j]); } } } if (mode === "build") { if (up.length) { (st.all = st.all || []).push(...up); (st.tiles = st.tiles || []).push(...added); st.n += added.length; S.ghost({ type: piece, tiles: st.tiles, rot, level: 1, height: tall, ok: true }); hintLine(`${plural(st.tiles.length, "tile")} marked out.`, talOf(st.all)); if (navigator.vibrate) navigator.vibrate(4); } return; } if (del.length) { const went = step([], del, { group: st.n > 0 }); if (!went) { st.dry = true; return; } st.n += del.length; if (navigator.vibrate) navigator.vibrate(4); } };
  if (st.x === undefined) go(x, y); else { let cx = st.x, cy = st.y; while (cx !== x || cy !== y) { if (Math.abs(x - cx) >= Math.abs(y - cy)) cx += Math.sign(x - cx); else cy += Math.sign(y - cy); go(cx, cy); } } st.x = x; st.y = y; }
function undo(again) { const last = !again && mine.undoStack[mine.undoStack.length - 1], done = new Set(); if (last && C) { for (const id of last.lays || []) if (C.R.works[id]) { C.R.cancel(id); undoOf.delete(id); } if (C.R.haul) for (const id of [...last.up.map((b) => b.id), ...last.del]) if (C.R.works[id]) { C.R.cancel(id); done.add(id); } if (last.lays && !last.up.length && !last.del.length) { mine.undoStack.pop(); C.count(); C.keep(); choose(null); panel(); wake(2500); return; } }
  const before = new Map([...tiles.values()].flat().map((b) => [b.id, b])), st = again ? mine.redo() : mine.undo(); if (!st) return; if (C) { /* settle the books: undoing a building gives all of it back, undoing a removal takes back only what was saved from the remains; redo is the other way round */ const val = (b) => b ? C.R.worth(b) : {}, part = (d, r) => Math.floor(d * (SCRAP[r] || 0)), add = {}, off = {}; for (const b of st.up) { if (done.has(b.id)) continue; const o = before.get(b.id), n1 = val(b), n0 = val(o); for (const r in { ...n1, ...n0 }) { let d = (n1[r] || 0) - (n0[r] || 0); if (d > 0 && !again) d = part(d, r); if (d < 0 && again) d = -part(-d, r); if (d > 0) add[r] = (add[r] || 0) + d; else off[r] = (off[r] || 0) - d; } } for (const id of st.del) { if (done.has(id)) continue; const v = val(before.get(id)); for (const r in v) off[r] = (off[r] || 0) + (again ? part(v[r], r) : v[r]); } C.R.books.as("back", () => { if (!C.R.free) for (const r in add) C.R.res[r] = Math.max(0, C.R.res[r] - add[r]); C.R.refund(off, 1); }); C.count(); } if (C) { for (const id of [...st.up.map((b) => b.id), ...st.del]) { const w = C.R.works[id]; /* what was brought to the Beacon goes home */ if (w && w.won) C.R.cancel(id); else delete C.R.works[id]; } if (last && last.lays) mine.redoStack.pop(); if (again) for (const b of st.up) if (crewed(b) && !before.has(b.id)) C.R.job(b, "up"); } const list = [...st.up]; for (const id of st.del) { for (const s of tiles.values()) for (const b of s) if (b.id === id) list.push(b); } const all = new Map(); for (const s of tiles.values()) for (const b of s) all.set(b.id, b); for (const b of st.up) if (all.has(b.id)) list.push(all.get(b.id)); settleTiles(list); choose(null); panel(); }

/* ---------- a chosen piece ---------- */
/* what it does now, and beside it what the next level would do */
/* a field: what stands on it, how far it is, what the soil is like, and what he wants there (fields.js) */
let fieldLive = null; const SOIL = [[.75, "Rich"], [.5, "Good"], [.3, "Tired"], [-1, "Worn out"]], soon = (m) => m < 1 ? "in less than a minute" : `in about ${plural(Math.round(m), "minute")}`;
/* Removing is asked first, on the card itself: it names what would go and what salvage
   comes back (part of the stone, iron and wood; realm.js SCRAP), and Cancel puts the
   piece's own card back. The Remove brush asks once a visit, then works as before. */
let removeOk = false;
function confirmRemove(title, pieces, label, go, cancel, extra = "") {
  const c = $("#card"), list = [].concat(pieces).filter(Boolean), back = (() => { if (!C || C.R.free) return ""; const o = {}; for (const b of list) { const v = C.R.salvage(C.R.worth(b)); for (const r in v) o[r] = (o[r] || 0) + v[r]; } return C.words(o); })();
  fieldLive = null;
  c.replaceChildren(el("div", { class: "r", "data-sure": "1" }, el("div", {}, el("h3", {}, title), el("p", {}, `${extra ? extra + " " : ""}${back ? `${back[0].toUpperCase() + back.slice(1)} come back to your stores.` : "Salvage: nothing comes back."}`)), closeX(cancel)),
    el("div", { class: "acts own" }, act(label, go, "no"), act("Cancel", cancel, "go")));
  c.hidden = false; c.scrollTop=0; wake(1500);
}
// Only sample the open card. Replacing the changing section leaves the rest
// of the card (crop options, action buttons and scroll state) alone.
let watchedInventory=null;
// The label only changes on a displayed second. Sub-second ETA changes
// must not replace the icons. Skip hidden portions of long detail cards.
const inventoryKey = data => JSON.stringify(data,(k,v)=>k==="etaSec"?undefined:v);
const inventoryObserver = typeof IntersectionObserver==="function" ? new IntersectionObserver(entries=>{
  for(const entry of entries)if(watchedInventory?.node===entry.target) {
    watchedInventory.visible=entry.isIntersecting;
    if(entry.isIntersecting)refreshInventory();
  }
}) : null;
function inventorySection(b) {
  const data=buildingInventoryData(C.R,b), node=renderBuildingInventory(el,faces,data,{onOpenCarriers:()=>carrierViewSheet()});
  inventoryObserver?.disconnect();
  watchedInventory=node ? {b,node,last:inventoryKey(data),at:performance.now(),visible:true} : null;
  if(node)inventoryObserver?.observe(node);
  return node;
}
function refreshInventory() {
  const w=watchedInventory;
  if(!w)return;
  const card=$("#card");
  if(!w.node.isConnected || card.hidden){inventoryObserver?.disconnect();watchedInventory=null;return}
  if(!w.visible)return;
  const now=performance.now();
  if(now-w.at<480 || card.matches(":active") || $("#sheet").open)return;
  w.at=now;
  const data=buildingInventoryData(C.R,w.b), key=inventoryKey(data);
  if(key===w.last || !data)return;
  const next=renderBuildingInventory(el,faces,data,{onOpenCarriers:()=>carrierViewSheet()});
  if(next){
    // Keep the observed section itself mounted so scroll anchoring and
    // visibility state survive each pickup.
    w.node.dataset.source=next.dataset.source;
    w.node.replaceChildren(...next.childNodes);
    w.last=key;
  }
}
function fieldCard(f, t) {
  const F = C.R.fields, c = $("#card"), n = f.tiles.length, again = () => { C.keep(); const g = F.at(t.x, t.y); g ? fieldCard(g, t) : choose(null); wake(2000); }, title = el("h3", {}, "", el("small", {}, plural(n, "tile"))), say = el("p"), soil = el("u"), word = el("b"), next = el("p", { class: "yield" }), pics = STAGES.map((s, i) => el("span", { title: STAGE(f.crop, i) }, faces.crop(f.crop === "rest" ? "rest" : f.crop, i))), strip = el("div", { class: "stages", role: "img" }, ...pics), wait = f.want !== f.crop && f.crop !== "rest" && f.ph !== "plough" && f.ph !== "sow";
  const note = f.want === f.crop ? CROPS[f.want].say : wait && !(f.turn && f.crop === "beans") ? `${CROPS[f.want].name} next, after this harvest.` : f.crop === "beans" ? `Beans mend the soil. ${CROPS[f.want].name} comes after them.` : f.crop === "rest" ? `Then ${CROPS[f.want].name.toLowerCase()} again.` : CROPS[f.want].say;
  c.replaceChildren(el("div", { class: "r" }, detailArtNode(el, { entity: cropEntityId(f.crop), type: "farm", level: 1, label: (CROPS[f.crop] && CROPS[f.crop].name) || "Field", manifest: getLoadedManifest() }), el("div", {}, title, say), closeX(() => choose(null))), strip,
    act("Watch work",()=>{const tile=stackOf(t.x,t.y).find(b=>b.type==="farm");if(tile)watchWork(tile)},"watch-work"),
    el("div", { class: "meters" }, el("div", { class: "meter" }, el("span", {}, "Soil"), el("i", {}, soil), word)), next,
    el("div", { class: "shapes crops", role: "group", "aria-label": "What to grow here" }, ...Object.entries(CROPS).map(([k, q]) => el("button", { type: "button", "data-k": k, "aria-pressed": String(f.want === k), "aria-label": `${q.name}. ${q.say}`, onclick: () => { F.choose(f, k); again(); } }, faces.crop(k, k === "rest" ? 3 : 4), el("span", {}, q.name)))),
    el("div", { class: "how" }, el("p", { class: "hint" }, note), wait ? el("button", { type: "button", class: "tog", onclick: () => { F.choose(f, f.want, true); again(); } }, "Plough it in") : null),
    el("div", { class: "how" }, el("p", { class: "hint" }, f.want === "rest" ? "Sheep graze it until you choose a crop." : f.turn ? "Beans follow corn, and worn-out soil rests." : "Always the same crop. The soil will tire."), f.want === "rest" ? null : el("button", { type: "button", class: "tog", "aria-pressed": String(f.turn), onclick: () => { f.turn = !f.turn; f.rk = null; C.R.census(); again(); } }, "Take turns")),
    inventorySection(f.b),
    el("div", { class: "acts own" }, el("button", { type: "button", class: "act q", onclick: () => { setMode("build"); pickPiece("farm"); } }, icon("M12 5v14M5 12h14"), el("span", {}, "Make it bigger")), el("button", { type: "button", class: "act q no", onclick: () => { const b = stackOf(t.x, t.y).slice(-1)[0]; confirmRemove("Give up this tile?", b, "Give up this tile", () => { step([], [b.id]); choose(null); }, () => choose(t), `This tile of the ${TYPES[b.type].label.toLowerCase()} goes.`); } }, icon("M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"), el("span", {}, "Give up this tile"))));
  { const r = c.querySelector(".crops"), on = r.querySelector("[aria-pressed=true]"); c.hidden = false; if (on && on.offsetLeft - r.offsetLeft + on.offsetWidth > r.clientWidth - 8) r.scrollLeft = on.offsetLeft - r.offsetLeft - 90; }
  let was = ""; fieldLive = () => { const g = F.at(t.x, t.y); if (g !== f || c.hidden) { fieldLive = null; return; } const key = f.ph + f.crop + f.want; if (was && was !== key && !c.matches(":active")) { fieldCard(f, t); return; } was = key; const s = F.stage(f), x = F.next(f), name = CROPS[f.crop].name; title.firstChild.textContent = f.crop === "rest" ? "Land at rest" : name; say.textContent = f.ph === "plough" ? `Being ploughed for ${name.toLowerCase()}.` : f.ph === "sow" ? `Being sown with ${name.toLowerCase()}.` : f.ph === "grow" ? s === 4 ? "Ripe. They're fetching the scythes." : `${STAGE(f.crop, s)}. Ripe ${soon(CROPS[f.crop].grow - f.t)}.${C.R.rain > .2 ? " The rain brings it on." : ""}` : f.ph === "reap" ? "Being reaped." : f.want === "rest" ? "Sheep keep the grass down and feed the soil." : `Sheep are on it. Ploughed again ${soon(CROPS.rest.grow - f.t)}.`; const p = f.ph === "grow" ? f.t / CROPS[f.crop].grow * 5 : f.ph === "reap" ? 5 : f.ph === "rest" ? f.t / CROPS.rest.grow * 5 : 0; pics.forEach((e, i) => { e.style.setProperty("--p", Math.round(clamp(p - i, 0, 1) * 100) + "%"); e.classList.toggle("on", p > i); }); strip.setAttribute("aria-label", say.textContent); soil.style.width = Math.round(f.soil * 100) + "%"; soil.parentElement.parentElement.className = "meter" + (f.soil < .3 ? " bad" : f.soil < .5 ? " mid" : ""); word.textContent = SOIL.find((q) => f.soil >= q[0])[1]; const w = x && CROPS[f.crop].ware && F.wares(f); next.replaceChildren(...(w ? ["The harvest will be about ", el("b", {}, String(Math.round(Object.values(w)[0] * n))), ...(w.tops ? [" hemp and ", el("b", {}, String(Math.round(w.tops * n))), " hemp tops."] : [` ${CALL[Object.keys(w)[0]]}.`])] : x ? ["The harvest will be about ", el("b", {}, x.food.toLocaleString("en-US")), " food."] : ["Nothing is harvested here, but the next crop will be better for it."])); }; fieldLive(); wake(1500);
}
/* what a level is worth: now, and after the next one. A row that stays the same says so by having one number */
function worthIt(n, lv, next = true, t = "") { const a = facts(n, lv, t), nx = nextStep(n, lv), b = next && nx ? facts(n, nx, t) : null, rows = a.map(([t, v], i) => el("div", {}, el("span", {}, t), el("b", {}, v), ...(b && b[i][1] !== v ? [el("i", { "aria-label": "after the upgrade" }, b[i][1])] : []))), add = b ? Array.from({ length: nx - lv }, (_, i) => unlocks(n, lv + 1 + i)).flat() : []; if (add.length) rows.push(el("div", {}, el("span", {}, "New soldier"), el("i", { class: "new" }, add.join(", ")))); return rows.length ? [el("div", { class: "facts" }, ...rows)] : b && isBuilding(n) ? [el("p", { class: "none" }, "It looks finer, and does the same.")] : []; }
function inspectCatalog(t) {
  if (!t || !TYPES[t]) return;
  loadDetailManifest();
  if (folk) folk.close();
  fieldLive = null;
  const c = $("#card"), T = TYPES[t], lv = 1;
  const dp = detailData({ R: C ? C.R : null, type: t, level: lv, manifest: getLoadedManifest() });
  const fallback = thumb(t, T.surface || t === "wall" ? 1 : 2);
  const art = detailArtNode(el, { type: t, level: lv, label: T.label, manifest: getLoadedManifest(), fallbackNode: fallback });
  const pips = el("div", { class: "pips", "aria-label": `Up to ${dp.maxLevel} ${dp.maxLevel === 1 ? "level" : "levels"}` });
  if (dp.maxLevel > 1) for (let i = 1; i <= dp.maxLevel; i++) pips.append(el("i", { class: i === 1 ? "on" : "" }));
  const close = () => { delete c.dataset.catalog; c.hidden = true; wake(); };
  const price = dp.cost && !C.R.short(asCost(dp.cost)) ? C.R.preview(dp.cost) : dp.cost;
  const costRow = C && !C.R.free && dp.cost ? el("div", { class: "dp-sec", "data-sec": "cost" }, el("h4", {}, "Build cost"), faces.bill(price, { short:scant(dp.cost), names: (g) => CALL[g], apart: 1 })) : null;
  c.dataset.catalog = "1";
  c.replaceChildren(
    el("div", { class: "r" }, art, el("div", {}, el("h3", {}, T.label), el("p", {}, `${dp.groupName || "Catalog"}${dp.maxLevel > 1 ? ` · up to Level ${dp.maxLevel}` : ""}`), pips), closeX(close)),
    ...renderDetailSections(el, dp),
    ...(costRow ? [costRow] : []),
    el("div", { class: "acts own" },
      act("Place it", () => { delete c.dataset.catalog; c.hidden = true; if (mode !== "build") setMode("build"); pickPiece(t); putHere(); }, "go"),
      act("Close", close))
  );
  c.hidden = false; c.scrollTop=0; wake(1500);
}
let timberWatch=null;
function watchWork(b,construction=false){
  if(timberWatch || film || stroll)return;
  fly=null; trail=null; withHim=false; vel=[0,0]; keysDown.clear();
  S.turnTo=undefined;
  choose(null);
  timberWatch=watchTimber({R:C.R,S,peek:C.peek,b,el,wake,construction,
    setPaused:paused=>{C.R.pauseProduction(b.id,paused);C.count();C.keep();},
    perch:()=>voice.perch(),testDraw:TEST?()=>draw():null,done:()=>{
    timberWatch=null;
    if(C.R.blocks().has(b.id)||C.R.works[b.id]?.tiles)choose({x:b.x,y:b.y});
    if(TEST)draw();
  }});
}
function choose(t) { planting=null; if (C && C.R.spells) C.R.spells.aim = C.R.spells.sky.aim = null; if (t && C && C.peek && C.peek.on && !C.peek.on.shut) { const b = C.peek.on.b, f = b.foot || [0, 0, 1, 1]; if (t.x >= b.x - f[0] && t.y >= b.y - f[1] && t.x < b.x - f[0] + f[2] && t.y < b.y - f[1] + f[3]) { peekCard(); return; } C.peek.close(); } if (folk) folk.close(); if (plan) unplan(); const big = t && L.bigAt(t.x, t.y); if (big) t = { x: big.x, y: big.y }; chosen = t; if (t) voice.hush(); { const b = t && C && L.plotAt(t.x, t.y) === me && stackOf(t.x, t.y).slice(-1)[0]; const f = b && b.type === "farm" && C.R.fields && C.R.fields.at(t.x, t.y); S.select(big || (f ? { x0: f.x0, y0: f.y0, w: f.w, d: f.d, t: C.R.fields.shape(f) } : t && { x: t.x, y: t.y, t: b && b.foot && b.foot[5] })); } loadDetailManifest(); fieldLive = null; const c = $("#card"); delete c.dataset.catalog; if (!t) { c.hidden = true; return; } const p = L.plotAt(t.x, t.y), n = L.name(t.x, t.y); const layId = p === me && C ? C.R.layAt(t.x, t.y) : ""; if (layId) { const w = C.R.works[layId], b = C.R.about(layId, w), c = $("#card"); c.replaceChildren(el("div", { class: "r" }, detailArtNode(el, { entity: "construction_site", type: b.type, level: b.level || 1, label: TYPES[b.type].label, manifest: getLoadedManifest(), fallbackNode: thumb(b.type, b.level || 1) }), el("div", {}, el("h3", {}, TYPES[b.type].label), el("p", {}, `${plural(w.tiles.length, "tile")} in this stretch`)), closeX(() => choose(null))),
    ...(b.type==="quarry" ? [act("Watch construction",()=>watchWork({...b,id:layId},true),"watch-work")] : []),
    workCard(layId)); c.hidden = false; return; } if (p === me && n === "farm" && C.R.fields && C.R.fields.at(t.x, t.y)) { fieldCard(C.R.fields.at(t.x, t.y), t); return; } if (p === me && n === "beacon" && C && C.R.wonder) { const b = stackOf(t.x, t.y).find((q) => q.type === "beacon"); if (b) { beaconCard(b); return; } } if (!p || !n) { chosen = null; S.select(null); c.hidden = true; return; } const T = TYPES[n], own = p === me, idx = (t.y - p.y0) * PLOT + t.x - p.x0, lv = clamp(p.level[idx] || 1, 1, 5), st = p.stack[idx]; const s = stackOf(t.x, t.y), top = s[s.length - 1];
  const quiet = (d, label, fn, cls = "", off, say) => el("button", { type: "button", class: "act q " + cls, disabled: !!off, onclick: fn, title: say || null }, icon(d), el("span", {}, label)); let better0 = null; const redo = () => { choose({ x: t.x, y: t.y }); panel(); }; const acts = el("div", { class: "acts" });
  const has = n === "wall" && L.stepsAt(t.x, t.y) > 0, stair = own && has ? top : null, up = has ? S.runs.upstair(t.x, t.y) : null, higher = n === "wall" && !has ? S.runs.higher(t.x, t.y) : [];
  /* a whole stretch is bettered at once: every tile that touches and is of the same make */
  const better = (n === "wall" || n === "palisade") && own && top ? nextStep(n, lv) : 0, run = better ? stretch((x, y) => { const q = stackOf(x, y).find((b) => b.type === n); return q && !C.R.layAt(x, y) ? q : null; }, t.x, t.y) : [], ups = run.flatMap(([x, y]) => stackOf(x, y).filter((b) => b.type === n).map((b) => ({ ...b, level: better }))); if (better && ups.length) { acts.append(pay(`${NAMED[n][better]}, ${plural(run.length, "tile")}`, sumOf(ups, (id) => mine.get(id)), () => { if (step(ups, [])) { sent(1); redo(); } }, { cls: "wide" })); }
  let pitUpgrade=null;
  const connectedPit=own && n==="quarry" && top && C.R.quarries?.get(top.id)?.cell?.site?.cells.length>1;
  if(connectedPit){
    const order=quarryUpgrade(C.R,top);
    if(order.length && (order.length>1 || order[0].id!==top.id)){
      const label=NAMED.quarry[order[0].level]+" · "+plural(order.length,"tile");
      const quote=sumOf(order,id=>mine.get(id));
      pitUpgrade=el("div",{class:"acts"},pay(label,quote,()=>{
        // A crew may have finished or started work since this card opened.
        const now=quarryUpgrade(C.R,top);
        if(now.length!==order.length || now.some((b,i)=>b.id!==order[i].id || b.level!==order[i].level) ||
            JSON.stringify(sumOf(now,id=>mine.get(id)))!==JSON.stringify(quote)){
          redo();toast("The quarry changed. Check the new cost.");return;
        }
        if(step(now,[]))redo();
      },{cls:"pit-upgrade"}));
    }
  }
  if(own && n==="forester" && top && !jobOf(top) && C.R.fellers && !C.R.free){
    acts.append(act("Plant a grove",()=>plantCard(top),"go"));
  }
  if (own && n === "magetower" && top && !jobOf(top) && C.R.spells) acts.append(act("Wake a wood", () => { const at = C.R.spells.best(); if (!at) { toast("No tree of yours has been felled that isn't up again. There is nothing to wake.", 4200); return; } goTo(at.x, at.y, clamp(S.cam.z, 26, 44), 1.4); woodCard(at.x, at.y); }, "go"), pay("Call for rain", C.R.spells.sky.price("rain"), callRain, { cls: "wide" }), act("Call down lightning", () => toStorm(), "go"));
  if (own && n === "library" && top && !jobOf(top) && C.book) acts.append(act("Read the chronicle", () => { choose(null); C.book(); }, "go"));
  if (own && (n === "barracks" || n === "keep") && top && !jobOf(top)) acts.append(act("Army & defense", () => armyViewSheet(), "go")); if (own && n === "bank" && top && !jobOf(top)) acts.append(act("Treasury", () => treasuryViewSheet(), "go")); if (own && n === "market" && top && !jobOf(top)) acts.append(act("Trade & prices", () => tradeViewSheet(), "go"), act("Treasury", () => treasuryViewSheet()), act("Travel & trade", () => W.openAtlas?.())); if (own && n === "townhall" && top && !jobOf(top)) acts.append(act("Town census", () => censusViewSheet(), "go"), act("Faith & morale", () => moraleViewSheet()), act("Treasury", () => treasuryViewSheet())); if (own && (n === "healer" || n === "apothecary") && top && !jobOf(top)) acts.append(act("Health & healers", () => healthViewSheet(), "go")); if (own && n === "bathhouse" && top && !jobOf(top)) acts.append(act("Faith & morale", () => moraleViewSheet(), "go"), act("Health & healers", () => healthViewSheet())); if (own && (n === "chapel" || n === "theater") && top && !jobOf(top)) acts.append(act("Faith & morale", () => moraleViewSheet(), "go")); if (own && (n === "warehouse" || n === "workshop" || n === "road" || n === "street") && top && !jobOf(top)) acts.append(act("Roads & paths", () => roadsViewSheet(), (n === "road" || n === "street") ? "go" : "")); if (own && n === "serai" && top && !jobOf(top) && C.R.traders && !C.R.free) acts.append(act(C.R.traders.here().length ? "Sit down with your guests" : "Who is coming", () => C.bazaar.open()));
  if (own && n === "palisade" && top) { const R = stretch((x, y) => { const q = stackOf(x, y).find((b) => b.type === n); return q && !C.R.layAt(x, y) ? q : null; }, t.x, t.y), W = R.map(([x, y]) => make("wall", x, y, { rotation: 0 })); acts.append(pay(`Rebuild in stone, ${plural(R.length, "tile")}`, sumOf(W, () => null), () => { if (step(W, R.map(([x, y]) => stackOf(x, y).find((b) => b.type === n).id))) { sent(1); redo(); } }, { cls: "wide" })); }
  if (own && n === "wall") { const turn = (type) => { step([make(type, t.x, t.y, { rotation: 0 })], s.map((b) => b.id)); redo(); }, walls = s.filter((b) => b.type === "wall"); acts.append(act("Raise", () => { step([make("wall", t.x, t.y, { level: gradeAt(t.x, t.y) })], []); redo(); }, "", st >= HIGHEST), act("Lower", () => { step([], [walls[walls.length - 1].id, ...(st === 1 && stair ? [stair.id] : [])]); st > 1 ? redo() : choose(null); }));
    if (stair) { if (up.choices > 1) acts.append(act("Turn the stairs", () => { const at = S.runs.higher(t.x, t.y), now = at.indexOf(up.i), want = at[(now + 1) % at.length]; let r = 0; for (let k = 0; k < 4; k++) { L.put(t.x, t.y, "wall", 1, 0, st, 1 + k); if (S.runs.upstair(t.x, t.y).i === want) { r = k; break; } } step([{ ...stair, rotation: r }], []); redo(); })); acts.append(act("Take the stairs off", () => { step([], [stair.id]); redo(); }, "no")); }
    else { if (higher.length) acts.append(act("Add stairs up", () => { step([make("stairs", t.x, t.y, { rotation: 0 })], []); redo(); }, "go")); acts.append(act("Make a gate", () => turn("gate")), act("Make a tower", () => turn("tower"))); if (st > 1) acts.append(act("Remove", () => confirmRemove("Remove the wall?", s, "Remove the wall", () => { step([], s.map((b) => b.id)); choose(null); }, () => choose(t), `The whole wall here, ${plural(st, "level")} high, goes.`), "no")); } }
  else if (own && top && jobOf(top)) { /* what can be done with a job is on its own card (workCard) */ }
  else if (own) {
    const levels = (!isSurface(n) || n === "bridge" || n === "vineyard" || n === "quarry") && n !== "palisade" && stepsOf(n).length > 1, nx = nextStep(n, lv), was = lastStep(n, lv); if (levels && nx) { const up = { ...top, level: nx }, k = rank(n, nx)[0]; better0 = el("div", { class: "next" }, planned(top) ? faces.shape(n, nx, top.foot[4], top.foot[5]) : thumb(n, nx), el("div", { class: "to" }, el("b", {}, NAMED[n] ? NAMED[n][nx] : `Level ${k}`), ...worthIt(n, lv, true, planned(top)), null), pay(connectedPit ? "This tile" : "Upgrade", goodsFor(up, top), () => { step([up], []); redo(); })); }
    if (sizable(n) && top && (top.foot || !FOOT[n])) acts.append(quiet(homely(n) ? "M4 9l8-5 8 5v11H4zM12 20v-6M8 12h.01M16 12h.01" : "M4 11l5-4 5 4v9H4zM14 14h6v6h-6M9 20v-4M17 4v6M14 7h6", homely(n) ? "Shape" : "Size", () => resize(top), "", false, homely(n) ? "Change its shape or size" : "Add to it, or raise it")); if (["gate", "stairs", "bridge", "fence"].includes(n)) acts.append(quiet(TURNED, "Turn", () => { step([{ ...top, rotation: ((top.rotation || 0) + 1) % 4 }], [], { paid: true, calm: true }); redo(); }));
    if (FOOT[n] && !top.foot) acts.append(act("Full size", () => { for (let k = 0; k < 4; k++) { const r = ((top.rotation || 0) + k) % 4; if (!roomFor(n, top.x, top.y, r, top.id)) { step([{ ...top, rotation: r, foot: footFor(n, r) }], []); redo(); return; } } toast(`It needs ${groundOf(n)} of open ground around it.`); }, "go")); if (isBuilding(n) && top && C.peek && !C.R.works[top.id] && C.peek.look(top)) acts.append(quiet("M3 11l9-7 9 7M6 9.500V20h12V9.500M10 20v-5h4v5", "Look inside", () => lookIn(top))); if (!isSurface(n) && top) acts.append(quiet("M12 3v18M3 12h18M12 3l-2.500 2.500M12 3l2.500 2.500M12 21l-2.500-2.500M12 21l2.500-2.500M3 12l2.500-2.500M3 12l2.500 2.500M21 12l-2.500-2.500M21 12l2.500 2.500", "Move", () => move(top)));
    if (levels && was) acts.append(quiet("M12 5v14M6 13l6 6 6-6", "Downgrade", () => { step([{ ...top, level: was }], []); redo(); })); if (top && (MAKES[n] || RECIPE[n]) && !jobOf(top)) { const stopped = !!(C.R.stopped && C.R.stopped[top.id]); acts.append(quiet(stopped ? "M8 5v14l11-7z" : "M8 5h3v14H8zM14 5h3v14h-3z", stopped ? "Resume" : "Pause", () => { C.R.pauseProduction(top.id, !stopped); C.count(); C.keep(); redo(); }, stopped ? "go" : "", false, stopped ? "Resume production" : "Pause production")); } { const back = !C.R.free && C.words(C.R.salvage(C.R.worth(top))); acts.append(quiet("M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13", "Take down", () => confirmRemove(`Take down the ${T.label.toLowerCase()}?`, top, "Take it down", () => { takeDown(top); choose(null); if (back) toast(`Coming down. ${back[0].toUpperCase() + back.slice(1)} come back to your stores.`, 4200); }, () => choose(t)), "no", false, back ? `${back} come back` : null)); acts.classList.add("own"); }
  }
  const shown = !isSurface(n) || n === "vineyard" || n === "bridge" || n === "quarry"; const [at, of] = own ? rank(n, lv) : [lv, 5], pips = el("div", { class: "pips", "aria-label": `Level ${at} of ${of}` }); if (shown && of > 1) for (let i = 1; i <= of; i++) pips.append(el("i", { class: i <= at ? "on" : "" })); const dpPeek = own && isBuilding(n) && top && C.peek && !jobOf(top) ? (() => { try { return C.peek.look(top); } catch (_) { return null; } })() : null; const dp = detailData({ R: own ? C.R : null, b: top, type: n, level: lv, stackHeight: st, peekInfo: dpPeek, manifest: getLoadedManifest() }); const dpFallback = own && planned(top) ? faces.shape(n, lv, top.foot[4], top.foot[5]) : thumb(n, n === "wall" ? Math.min(5, st) : lv); const dpArt = detailArtNode(el, { type: n, level: lv, label: T.label, manifest: getLoadedManifest(), fallbackNode: dpFallback }); const biNode = own && top && !jobOf(top) && hasBuildingInventory(n) ? inventorySection(top) : null; const dpNodes = own && top && jobOf(top) ? [] : renderDetailSections(el, dp, { skipPurpose: true, skipStorage: !!biNode }); c.replaceChildren(el("div", { class: "r" }, dpArt, el("div", {}, el("h3", {}, T.label), el("p", {}, n === "wall" ? `${own ? `${NAMED.wall[Math.min(4, lv)]}, ` : ""}${plural(st, "level")} high${up && up.to ? `, stairs up to level ${L.stackAt(...up.to)}` : has ? ", stairs with nothing higher beside them yet" : ""}${own ? "" : `, in ${p.name}`}` : shown ? `${NAMED[n] && own ? NAMED[n][stepsOf(n)[at - 1]] : of > 1 ? `Level ${at} of ${of}` : ""}${big ? `${of > 1 ? ", " : ""}${big.w} by ${big.d} tiles${own && planned(top) && !homely(n) && withWhat(n, planned(top)) ? `, with ${withWhat(n, planned(top))}` : ""}` : ""}${own ? "" : `${of > 1 || big ? ", in " : ""}${p.name}`}` : own ? "Yours" : p.name), pips), closeX(() => choose(null))),
    ...(own && top?.foot && ["up","grow"].includes(jobOf(top)?.k) &&
      (homely(n) || (["sawmill","lumber","warehouse"].includes(n) && !top.foot[5])) ?
      [act("Watch construction",()=>watchWork(top,true),"watch-work")] : []),
    ...(own && top && !jobOf(top) && (n==="quarry" || (foodShop(n) && foodOrigin(top,S)) || ((n==="lumber" || n==="sawmill" || n==="mine" || n==="winery" || metalShop(n)) && timberOrigin(top,L))) ?
      [act("Watch work",()=>watchWork(top),"watch-work")] : []),
    ...(own && top && jobOf(top) ? [jobCard(top)] : own ? [...(top && C.R.fires && C.R.fires.about(top) ? [el("p", { class: "blaze" }, C.R.fires.about(top)), ...(C.R.fires.on && C.R.fires.on.id === top.id && !C.R.fires.on.bell ? [act("Ring the bell", () => { C.R.fires.ring(); choose({ x: top.x, y: top.y }); }, "go")] : [])] : []), ...(TRAINS[n] && top ? [C.training(top)] : []), ...(n === "healer" && top ? [C.ward(top)] : []), ...(n === "chapel" && top && C.R.graves && C.R.graves.L.some((g) => !g.yd) ? [el("p", { class: "none" }, `${plural(C.R.graves.L.filter((g) => !g.yd).length, "stone")} in the yard.`), act("Who lies here", () => visit.yard())] : []), ...(n === "bathhouse" && top && C.R.baths && C.R.baths.say() ? [el("p", { class: "none" }, C.R.baths.say())] : []), ...((n === "falconry" || n === "kennels") && top && C.R.hunt ? [el("p", { class: "none" }, C.R.hunt.say(top))] : []), ...((n === "dairy" || n === "smokehouse" || n === "saltworks") && top && C.R.cellars ? [el("p", { class: "none" }, C.R.cellars.say(top))] : []), ...((n === "goldsmith" || n === "scriptorium") && top && C.R.finery ? [el("p", { class: "none" }, C.R.finery.say(top))] : []), ...(n === "graveyard" && top && C.R.graves ? [el("p", { class: "none" }, C.R.graves.tells(top)), ...(C.R.graves.L.length ? [act("Who lies here", () => visit.yard())] : [])] : []), ...(n === "hunter" && top ? [el("p", { class: "none" }, gameSay(C.R.w.game(top, W.towns.joseph)))] : []), ...((n === "lumber" || n === "forester") && top && C.R.fellers ? [el("p", { class: "none" }, C.R.fellers.say(top))] : []), ...(n === "lumber" && top && C.R.hearths ? [el("div", { class: "seg cuts", role: "group", "aria-label": "What this camp cuts" }, ...CUTS.map((t, i) => el("button", { type: "button", "data-cut": i, "aria-pressed": String(C.R.hearths.mode(top) === i), onclick: () => { C.R.hearths.set(top, i); C.keep(); choose({ x: top.x, y: top.y }); } }, t))), el("p", { class: "none" }, C.R.hearths.tells(top))] : []), ...(RECIPE[n] && top && C.R.trades ? [el("p", { class: "none" }, C.R.trades.say(top))] : []), ...(n === "smithy" && top && C.R.kit && C.R.kit.master() ? [el("p", { class: "none" }, C.R.kit.tell())] : []), ...(n === "mine" && top && C.R.deep && !C.R.free && !C.R.works[top.id] ? [el("p", { class: "none" }, C.R.deep.tell(top))] : []), ...(top && C.R.homes ? homeCardBlock(el, C.R.homes, top) : []), ...(better0 ? [] : shown && !plan ? worthIt(n, lv, false, planned(top)) : []), ...(TRAINS[n] ? [] : folk.of(top)), ...(better0 ? [better0] : []), ...(pitUpgrade ? [pitUpgrade] : []), acts, ...(biNode ? [biNode] : []), ...dpNodes] : [])); if (own && top && (homely(n) || FOOT[n])) c.append(bookButton(el,n,jobOf(top)?"build":"levels")); c.hidden = false; }

/* ---------- moving ---------- */
function goTo(x, y, z, secs = 1.5) { trail = null; withHim = false; if (TEST) { Object.assign(S.cam, { x, y, z }); vel = [0, 0]; S.view(); return; } fly = { a: { ...S.cam }, b: { x: clamp(x, 0, 5000), y: clamp(y, 0, 5000), z }, t: 0, d: matchMedia("(prefers-reduced-motion: reduce)").matches ? .01 : secs }; vel = [0, 0]; wake(secs * 1000 + 2000); }
/* Lord Joseph: the game opens on him, the little house finds him, and a tap on him says what he is about (hero.js) */
let withHim = false; const NEARBY = () => (innerWidth < 760 ? 128 : 170); const toLord = (z = NEARBY(), secs = 1.5) => { const H = C && C.R.hero; if (!H) return false; const low = innerWidth < 760 ? innerHeight * .06 / z / S.sp : 0; goTo(H.x - S.fwd[0] * low, H.y - S.fwd[2] * low, z, secs); withHim = true; return true; };
/* where the controls and the cards are just now. A name or a mark that would lie half under one of them isn't shown (homework FD-23) */
let cover = [], coverAt = -1e9; const COVERS = ["#back", "#saved", "#top", "#mapwrap", "#when", "#stores", "#store-pop", "#pills", "#warn", "#goal", "#works", "#alarm", "#storm", "#side", "#card", "#tray", "#dock", "#army", "#toast.on"]; /* [name, where it lies]; now: measure again */ function covers(again) { const now = performance.now(); if (again || now - coverAt > 240) { coverAt = now; cover = COVERS.map((q) => [q, $(q)]).filter(([, e]) => e && !e.hidden).map(([q, e]) => [q, e.getBoundingClientRect()]).filter(([, r]) => r.width > 1); } return cover; } function covered(x0, y0, x1, y1) { return covers().some(([, r]) => x1 > r.left && x0 < r.right && y1 > r.top && y0 < r.bottom); }
function lordFrame() { const H = C.R.hero, t = $("#lordtag"); if (!H || !t || stroll) return; const z = S.cam.z, s = S.project(H.x, (H.m.rh ?? 0) + .33 * (z > 60 ? 1 : 1.5), H.y), on = z > 3 && z < 60 && s[0] > -60 && s[1] > 0 && s[0] < S.w + 60 && s[1] < S.h + 20 && !covered(s[0] - 40, s[1] - 24, s[0] + 40, s[1]); if (t.hidden === on) t.hidden = !on; if (on) t.style.transform = `translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px) translate(-50%,-100%)`; if (withHim && !fly && !TEST) { const low = innerWidth < 760 ? innerHeight * .06 / z / S.sp : 0, c = S.cam; c.x += (H.x - S.fwd[0] * low - c.x) * .06; c.y += (H.y - S.fwd[2] * low - c.y) * .06; if (H.m.path) wake(400); } const d = $("#card .doing:not([data-who])"); if (d && d.textContent !== H.doing + ".") d.textContent = H.doing + "."; }
/* down into the street (stroll.js) */
let stroll = null, enteringWalk = false; async function walkHim() { if (film || stroll || enteringWalk) return; if (!C?.R?.hero?.m) { toast("Lord Joseph is not available on the map right now.", 3600); return; } enteringWalk = true; choose(null); setMode("look"); withHim = false; trail = null; fly = null; vel = [0, 0]; if (C.peek && C.peek.on) C.peek.close(); let Stroll;
  try { ({Stroll}=await import("./stroll.js")); }
  catch (_) { toast("Street view did not load. Try Walk again.",5000); return; }
  finally { enteringWalk = false; }
  if (stroll || film) return; D.street.after(D); try { stroll = new Stroll({ S, C, el, wake, rooms: (b) => { try { return !!C.peek.look(b); } catch (_) { return false; } }, inside: (b) => lookIn(b), done: () => { stroll = null; delete document.body.dataset.stroll; if (!TEST) finely(); S.cam.z = clamp(S.cam.z, 40, Z.max); withHim = true; wake(3000); } }); } catch (_) { stroll = null; delete document.body.dataset.stroll; if (S) S.eye = null; toast("Street view could not start. Returned to map.", 4200); return; } if (!TEST) finely(); wake(3000); }
function lordCard() { choose(null); const H = C.R.hero, m = H.m, c = $("#card"), show = () => { const on = withHim; c.replaceChildren(el("div", { class: "r" }, detailArtNode(el, { entity: "lord_joseph", label: "Lord Joseph", manifest: getLoadedManifest(), fallbackNode: faces.bust(C.T, "lord") }), el("div", {}, el("h3", {}, "Lord Joseph"), el("p", { class: "doing" }, (H.doing || "Looking over his land") + ".")), closeX(() => { choose(null); })), el("div", { class: "meters" }, el("div", { class: "meter" + (m.hp < m.max * .5 ? " mid" : "") }, el("span", {}, "Strength"), el("i", {}, el("u", { style: `width:${Math.round(100 * m.hp / m.max)}%` })), el("b", {}, m.spent > 0 ? "Worn down" : m.hp >= m.max * .9 ? "Whole" : "Hurt"))), el("p", { class: "none" }, "Nothing can kill him. Left alone he goes about his day; send him somewhere and he stays a while, and he goes to meet raiders by himself."), el("div", { class: "acts" }, act(on ? "Stop following" : "Follow", () => { if (withHim) withHim = false; else toLord(Math.max(S.cam.z, 60)); show(); }, "go"), ...(C.R.court && C.R.court.on ? [act("Hear who has come", () => visit.court(), "go")] : []), act("Walk as him", walkHim, C.R.court && C.R.court.on ? "" : "go"), act("Send him", () => { choose(null); setMode("army"); C.pick([m.id]); toast("Tap where he should go."); }))); }; show(); c.hidden = false; wake(1500); }
/* looking inside: the roof comes off, and a tap takes him from floor to floor */
function lookIn(b) { if (mode === "army") setMode("look"); if (!C.peek.open(b)) { toast("There's nothing to see in there yet."); return; } choose(null); const [cx, cy, wide] = C.peek.frameOn(), z = clamp(b.type==="granary"?Math.min(innerWidth*.88,innerHeight*.98)/2:b.type==="warehouse"?Math.min(innerWidth*.93,1050)/(wide*1.2):Math.min(innerWidth * .84, 780) / (wide * 1.36), 60, 420), low = innerWidth < 760 ? innerHeight * .10 / z / S.sp : 0; goTo(cx - S.fwd[0] * low, cy - S.fwd[2] * low, z, 1.1); peekCard(); wake(4000); }
function focusStore(o,bay) {
  const [x,,z,a]=o.at, k=o.k, local=bay<0?0:(bay-1)*.92*k;
  const wide=bay<0?3.6:1.75, small=innerWidth<760;
  const zoom=clamp(Math.min(innerWidth*.93,1050)/wide,60,420);
  const lift=(o.I.base+o.I.storey*o.f+.095)*k;
  const low=((small?innerHeight*.138:0)/zoom-lift*Math.sqrt(Math.max(0,1-S.sp*S.sp)))/S.sp;
  o.bay=bay;
  goTo(x+Math.cos(a)*local-Math.sin(a)*.25*k-S.fwd[0]*low,
       z-Math.sin(a)*local-Math.cos(a)*.25*k-S.fwd[2]*low,zoom,.55);
}
function peekCard() { const o = C.peek.on, c = $("#card"), I = o.I, names = I.names || ["Ground floor", "Upstairs", "Top floor", "Attic"]; if (folk) folk.close(); c.replaceChildren(el("div", { class: "r" }, el("div", {}, el("h3", {}, TYPES[o.b.type].label), el("p", {}, I.say || (o.b.type==="granary"&&!C.R.free?"Each full container holds ten units.":o.b.type==="warehouse"?"Provisions, tools and dry wares. The three doors lead to separate bays.":"The roof is off. Tap anyone to see who it is."))), closeX(() => { C.peek.close(); c.hidden = true; wake(2500); })), I.floors > 1 ? el("div", { class: "seg", role: "group", "aria-label": "Floor" }, ...Array.from({ length: I.floors }, (_, i) => el("button", { type: "button", "aria-pressed": String(i === o.f), onclick: () => { C.peek.floor(i); if(o.b.type==="warehouse")focusStore(o,o.bay??-1); peekCard(); wake(2500); } }, names[i] || `Floor ${i + 1}`))) : "",
    o.b.type==="warehouse"?el("div",{class:"seg bay-map",role:"group","aria-label":"Inspect bay"},
      ...["All bays","Food","Tools","Wares"].map((title,i)=>el("button",{type:"button","aria-pressed":String((o.bay??-1)===i-1),
        onclick:()=>{focusStore(o,i-1);peekCard();wake(2200);}},title))):"",
    el("div", { class: "acts" }, ...(["warehouse","granary"].includes(o.b.type) && !C.R.free ? [act("Stock by bay",()=>{
    const q=storeFor(C.R,o.b);
    if(q) sheet("stock-bays","Stock by bay",...stockSheet(el,q,C.inspectGood,C.R));
    else toast("This store is not taking deliveries yet.");
  })] : []),bookButton(el,o.b.type,"inside"), act(I.back || "Put the roof back", () => { C.peek.close(); c.hidden = true; wake(2500); }, "go"))); c.hidden = false; }
/* a wood: what stands, what has been felled, and what the mages could do about it (spells.js). The ring on the ground shows how far */
/* rain and lightning (skies.js) */
const refused = (no, k) => { const Q = C.R.spells.sky; return no === "tower" ? "That takes a mages' tower." : no === "level" ? `That takes a mages' tower of level ${CALL_[k].lv}.` : no === "busy" ? "The mages are still at the last one." : no === "rest" ? `The mages are resting. ${Q.rest > 90 ? `Give them ${Math.ceil(Q.rest / 60)} minutes` : `They need ${Math.ceil(Q.rest)} seconds`} more.` : no === "nobody" ? "Nobody stands in the ring." : `You haven't enough ${CALL[no] || no}.`; };
function callRain() { const Q = C.R.spells.sky, no = Q.call("rain", S.cam.x, S.cam.y, (g) => have(C.R, g), (g, m) => take(C.R, g, m)); if (no) { toast(refused(no, "rain"), 3800); return; } C.keep(); C.count(); choose(null); const f = Q.on.from; goTo(f[0], f[1] - 1.5, clamp(S.cam.z, 24, 40), 1); toast("The mages are calling for rain. Fields come on a third faster while it falls.", 5600); wake(12000); }
/* where most of them are; nobody anywhere: say so */
function toStorm() { const Q = C.R.spells.sky, no = Q.why("storm", (g) => have(C.R, g)), at = Q.thick(); if (["tower", "level", "busy", "rest"].includes(no)) { toast(refused(no, "storm"), 3800); return; } if (!at) { toast("There is nobody to strike. When raiders come, or your scouts find their camp, the mages can reach them.", 5200); return; } goTo(at.x, at.y, clamp(innerWidth / (2.3 * RING[Math.max(3, Q.level())]), 24, 60), 1.1); stormCard(at.x, at.y); }
function stormCard(x, y) {
  choose(null); setMode("look"); const Q = C.R.spells.sky, q = Q.look(x, y), c = $("#card"), has = (g) => have(C.R, g), off = () => { Q.aim = null; c.hidden = true; wake(); }; Q.aim = { x, y, r: q.r }; if (navigator.vibrate) navigator.vibrate(6); const go = () => { /* they may have walked on since */ const no = Q.call("storm", x, y, has, (g, m) => take(C.R, g, m)); if (no) { toast(refused(no, "storm"), 3400); return; } C.keep(); C.count(); c.hidden = true; wake(16000); };
  c.replaceChildren(el("div", { class: "r" }, el("div", {}, el("h3", {}, "Lightning"), el("p", {}, `${q.n ? plural(q.n, "raider") : "No raider"} in the ring.`)), closeX(off)), el("p", { class: "none" }, `${q.bolts} bolts. They find the raiders and leave your own people alone. Tap somewhere else to move the ring.`), el("div", { class: "acts" }, pay("Strike", q.price, go, { cls: "wide" }))); c.hidden = false; c.scrollTop=0; wake(1500);
}
/* while raiders are on their way and the mages can do something about it, it is one touch away */
/* a fire: one button goes there and rings the bell */
function fireChip() { const F = C.R.fires, b = $("#alarm"), f = F && F.on; if (!b) return; const on = !!f && mode !== "build" && !(f.bell && f.gone); if (b.hidden === on) b.hidden = !on; if (on) { const t = f.bell ? "Go to the fire" : "Fire! Ring the bell"; if (b.lastChild.textContent !== t) b.lastChild.textContent = t; } }
function toFire() { const f = C.R.fires.on; if (!f) return; if (f.bell) f.gone = true; C.R.fires.ring(); setMode("look"); const [x, y, wide] = C.R.fires.scene(); goTo(x, y + .4, clamp(Math.min(innerWidth, innerHeight * .8) / (wide * 1.5), 34, 110), 1.4); fireChip(); wake(9000); }
function stormChip() { const Q = C.R.spells && C.R.spells.sky, b = $("#storm"); if (!Q || !b) return; const n = Q.foes().filter((m) => !m.lair).length, on = n > 0 && mode !== "build" && !Q.aim && !Q.why("storm", (g) => have(C.R, g), n); if (b.hidden === on) b.hidden = !on; }
let planting=null;
function plantCard(b) {
  choose(null);
  setMode("look");
  planting=b.id;
  const c=$("#card");
  c.replaceChildren(el("div",{class:"r"},el("div",{},el("h3",{},"Plant a grove"),
    el("p",{},"Tap open ground near this forester. A worker will plant up to five trees, one at a time.")),
    closeX(()=>{planting=null;c.hidden=true;})));
  c.hidden=false;
}
function markPlanting(x,y) {
  const f=C.R.fellers,b=f?.blocks("forester").find(t=>t.id===planting);
  if(!b||C.R.works[b.id]){
    choose(null);toast("This forester is unavailable.");return;
  }
  if(!f.within(b,x,y)){toast("Choose a spot closer to the forester.");return;}
  if(f.W.orders.size>=50){toast("Let the foresters finish a few orders first.");return;}
  const n=f.grove(b,x,y);
  if(!n){toast("Choose clear ground away from water, roads, buildings and old roots.");return;}
  choose(null);C.keep();wake(1600);
  toast(n===1?"One sapling marked for planting.":n+" saplings marked for planting.");
}
function woodCard(x, y) {
  choose(null); const Q = C.R.spells, q = Q.look(x, y), tw = Q.tower(), c = $("#card"), n = q.wake.length, has = (g) => have(C.R, g), why = Q.why(q, has), off = () => { Q.aim = null; }; if (navigator.vibrate) navigator.vibrate(6); if (tw) Q.aim = { x, y, r: q.r };
  const say = [q.stand ? `${plural(q.stand, "tree")} ${q.stand === 1 ? "stands" : "stand"}` : "", q.stumps ? plural(q.stumps, "stump") : "", q.young ? plural(q.young, "sapling") : ""].filter(Boolean).join(", "), acts = el("div", { class: "acts" });
  const f=C.R.fellers,trees=f.W,now=Date.now();
  const stump=trees.near(x,y,2.6,now,true).find(t=>t.g<.5 && trees.cut.has(t.key));
  if(stump){
    const house=f.blocks("forester").find(b=>!C.R.works[b.id]&&f.within(b,stump.x,stump.y));
    const queued=trees.orders.has(stump.key);
    if(queued)acts.append(act("Cancel stump removal",()=>{
      trees.orders.delete(stump.key);C.keep();woodCard(x,y);
    }));
    else if(house)acts.append(act("Remove nearest stump",()=>{
      if(!trees.markStump(stump.key)){toast("That stump is unavailable or the work list is full.");return;}
      C.keep();woodCard(x,y);wake(1800);
    }));
    acts.append(el("p",{class:"none"},queued?"A forester will clear this stump. This tile will stay bare.":
      house?"Removing a stump keeps its tile clear permanently.":"A nearby forester can remove stumps permanently."));
  }
  if (tw && n) { acts.append(pay(n === 1 ? "Wake it" : "Wake them", q.price, () => { const no = Q.cast(Q.look(x, y), has, (g, m) => take(C.R, g, m)); if (no) { toast(no === "busy" ? "The mages are still at the last one." : no === "whole" ? "Every tree is up here." : `You haven't enough ${CALL[no] || no}.`, 3400); return; } C.keep(); C.count(); c.hidden = true; S.cam.z < 22 && goTo(x, y, 26, 1); wake(14000); }, { cls: "wide" })); } else if (!tw && n && !C.R.has.magetower) acts.append(act("Build a mages' tower", () => { off(); c.hidden = true; setMode("build"); pickPiece("magetower"); const at = openGround(); if (at) planAt(...at); }, "go")); void why;
  c.replaceChildren(el("div", { class: "r" }, detailArtNode(el, { entity: "wood_grove", label: "A wood", manifest: getLoadedManifest() }), el("div", {}, el("h3", {}, "A wood"), el("p", {}, `${say || "No trees"} within ${Math.round(q.r)} tiles.`)), closeX(() => { off(); c.hidden = true; wake(); })), el("p", { class: "none" }, stump && trees.orders.has(stump.key) ? "The nearest stump is marked for removal." : n ? tw ? `Your mages can wake ${n === 1 ? "the one that was" : `the ${n} that were`} felled. ${n === 1 ? "It comes" : "They come"} up at once.` : "A stump grows again by itself in about three weeks, sooner where a forester has set a sapling. Mages could wake them all at once." : "Nothing here is waiting to grow."), acts); c.hidden = false; c.scrollTop=0; wake(1500);
}
// Repeated presses used to track the Lord, even on an expedition miles
// from the settlement. Home always brings the player back to the town.
function townFocus() {
  if (C.R.opening?.selectedSite && S.camp) return C.R.opening.campCenter();
  const hall = W.towns.joseph.find(b => b.type === "townhall" && !C.R.works[b.id]);
  if (hall) return [hall.x + .5, hall.y + .5];
  return me.heart;
}
function goHome() {
  const [x,y] = townFocus();
  vel = [0,0]; keysDown.clear(); S.turnTo = undefined;
  if (folk) folk.follow = false;
  if (mode !== "look" || plan) setMode("look");
  choose(null);
  goTo(x, y, S.camp ? Math.min(78,innerWidth/7) : 36, .85);
}
/* while his people arrive and set up their camp he may look where he likes, and as near as the scene itself goes (opening-shot.js) */
const takes = () => { if (S.directArrival && body.dataset.arrival !== "site_selection") S.handsOn = true; };
function zoomAt(px, py, z) { takes(); z = clamp(z, Z.min, S.directArrival ? Math.max(Z.max, 220) : Z.max); const a = S.pick(px, py); S.cam.z = z; S.view(); const b = S.pick(px, py); S.cam.x += a[0] - b[0]; S.cam.y += a[1] - b[1]; hold(); wake(); }
function hold() {
  // Keep a meaningful patch of land in frame even during inertial panning.
  const c = S.cam; /* fort238: clamp by viewport half-extent, not centre-only; empty grid was reachable at any zoom */
  const ix = Math.min(2500, (S.hw || innerWidth / c.z / 2) * .5), iy = Math.min(2500, (S.hd || innerHeight / c.z / 2) * .5);
  c.x = clamp(c.x, ix, 5000-ix);
  c.y = clamp(c.y, iy, 5000-iy);
}
function panBy(dx, dy) { takes(); withHim = false; if (folk) folk.follow = false; trail = null; const c = S.cam, u = -dx / c.z, v = dy / c.z / S.sp; c.x += S.right[0] * u + S.fwd[0] * v; c.y += S.right[2] * u + S.fwd[2] * v; hold(); wake(); }
const keysDown = new Set(), WAY = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, 1], w: [0, 1], arrowdown: [0, -1], s: [0, -1] };
/* one tile that way on the screen, whichever way the view is turned */
const tileWay = ([u, v]) => { if (!S.right) S.view(); const X = S.right[0] * u + S.fwd[0] * v, Y = S.right[2] * u + S.fwd[2] * v; return Math.abs(X) >= Math.abs(Y) ? [Math.sign(X), 0] : [0, Math.sign(Y)]; };
function steer(k) { if (plan && !sizing) { const [x, y] = tileWay(WAY[k]); planAt(plan.x + x, plan.y + y); return; } fly = null; vel = [0, 0]; if (TEST) panBy(-70 * WAY[k][0], 70 * WAY[k][1]); else keysDown.add(k); wake(); }
function turnView(d = 1) { if (TEST) { S.cam.yaw += d * Math.PI / 2; S.view(); return; } S.turnTo = (S.turnTo === undefined ? S.cam.yaw : S.turnTo) + d * Math.PI / 2; wake(1500); }

function wire() {
  addEventListener("resize", size); addEventListener("orientationchange", () => setTimeout(size, 60)); if (window.visualViewport) visualViewport.addEventListener("resize", size); const P = new Map(); let down = null, pinch = null, lastTap = 0; const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, tile = (p) => S.pick(p[0], p[1]).map(Math.floor);
  /* walls hide the ground behind them: when the piece in hand belongs on a wall, the wall under the finger is what is meant */
  const aim = (p) => (mode === "remove" || mode === "build" && (piece === "wall" || piece === "stairs")) && S.wallUnder(p[0], p[1]) || tile(p), slide = (p) => stroke && stroke.plane !== undefined ? S.pickAt(p[0], p[1], stroke.plane).map(Math.floor) : tile(p);
  const begin = (p) => { shapeAnchor = null; const w = aim(p); /* a stroke that starts on a wall slides along at the height where the finger touched it */ stroke = { done: new Set(), n: 0, plane: w[3] }; if (mode === "build" && shape !== "free") { stroke.a = w; shapeTo(w); } else { S.ghost(null); strokeTo(...w); } };
  const noGhost = () => { if (!plan) S.ghost(null); }; const ghostAt = (p) => { if (plan) return; if (mode !== "build") { S.ghost(null); return; } const [x, y] = aimed = aim(p); S.ghost({ type: piece, x, y, rot, level: 1, height: Math.max(1, tall - wallsOf(x, y)), ok: !canStand(piece, x, y) }); wake(); };
  cv.addEventListener("pointerdown", (e) => { cv.setPointerCapture(e.pointerId); const p = at(e); P.set(e.pointerId, p); fly = null; vel = [0, 0]; wake(); if (P.size === 1) { down = { p, last: p, t: performance.now(), moved: false, pan: e.button === 1 || e.button === 2, hist: [] }; if (mode === "army" && C.box && !down.pan) down.box = true; else if (mode === "army" && !down.pan && C.canDraw()) { const d = down; d.wait = setTimeout(() => { if (down !== d || d.moved || P.size !== 1) return; d.line = S.pick(p[0], p[1]).slice(0, 2); C.draft(d.line, d.line); if (navigator.vibrate) navigator.vibrate(14); wake(); }, 330); } else if (plan && !down.pan && (onPlan(p) || form && !sizing && grips && grips.over(p))) { const [u, v] = S.pick(p[0], p[1]); down.grab = [plan.x - u, plan.y - v]; } else if (mode === "build" && !down.pan) ghostAt(p); } else if (P.size === 2) { if (stroke) { stroke = null; } if (down) { clearTimeout(down.wait); if (down.line) C.drawn(null); } down = null; noGhost(); const [a, b] = [...P.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: S.cam.z, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; } });
  cv.addEventListener("pointermove", (e) => { const p = at(e); if (P.has(e.pointerId)) P.set(e.pointerId, p); if (pinch && P.size === 2) { const [a, b] = [...P.values()], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; panBy(m[0] - pinch.m[0], m[1] - pinch.m[1]); pinch.m = m; zoomAt(m[0], m[1], pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d); return; } if (!down) { if (e.pointerType === "mouse") { hover = () => mode === "build" && ghostAt(p); ghostAt(p); } return; } if (down.line) { down.to = S.pick(p[0], p[1]).slice(0, 2); C.draft(down.line, down.to); wake(); return; } if (down.box) { if (!down.moved && Math.hypot(p[0] - down.p[0], p[1] - down.p[1]) <= 8) return; down.moved = true; C.rect = [down.p, p]; wake(); return; } if (down.grab) { if (!down.moved && Math.hypot(p[0] - down.p[0], p[1] - down.p[1]) <= 8) return; down.moved = true; const [u, v] = S.pick(p[0], p[1]), x = Math.round(u + down.grab[0]), y = Math.round(v + down.grab[1]); if (x !== plan.x || y !== plan.y) planAt(x, y); return; } if (!down.moved && Math.hypot(p[0] - down.p[0], p[1] - down.p[1]) > 8) { down.moved = true; if (!down.pan && (mode === "build" && TYPES[piece].paint || mode === "remove")) begin(down.p); else { body.classList.add("drag"); noGhost(); } } if (!down.moved) return; if (stroke) { if (stroke.a) shapeTo(slide(p)); else strokeTo(...slide(p)); wake(); } else { const dx = p[0] - down.last[0], dy = p[1] - down.last[1]; panBy(dx, dy); down.hist.push([performance.now(), dx, dy]); if (down.hist.length > 6) down.hist.shift(); } down.last = p; });
  const end = (e) => { const p = at(e); P.delete(e.pointerId); if (P.size < 2) pinch = null; body.classList.remove("drag"); if (stroke && stroke.a) { if (e.type === "pointercancel") { S.ghost(null); hintLine(); } else layShape(); stroke = null; down = null; return; } if (stroke) { const { n, all, tiles: tileList } = stroke; stroke = null; down = null; if (mode === "build") { if (e.type === "pointercancel") { S.ghost(null); hintLine(); } else if (n && all && all.length) confirmBulkBuild(all, tileList || []); else if (!n) { const [x, y] = tile(p), why = canStand(piece, x, y); if (why === "land") whyNot(why, x, y); } } return; } if (!down) return; const d = down; down = null; clearTimeout(d.wait); if (d.line) { if (e.type === "pointercancel" || !d.to) C.drawn(null); else C.drawn(d.line, d.to); wake(2500); return; } if (d.box) { C.rect = null; if (d.moved && e.type !== "pointercancel") C.lasso(d.p, p); else if (e.type !== "pointercancel") C.tap(p, ...tile(p)); wake(); return; } if (d.grab) { if (!d.moved && e.type !== "pointercancel") { if (form && !moving) { if (grips && grips.tap(p)) planForm(); } else if (performance.now() - d.t < 500) buildPlan(); } return; } if (e.type === "pointercancel") { noGhost(); return; } if (d.moved) { const h = d.hist.filter((q) => performance.now() - q[0] < 90); if (h.length > 1) { const t = Math.max(16, performance.now() - h[0][0]); vel = [h.reduce((a, q) => a + q[1], 0) / t, h.reduce((a, q) => a + q[2], 0) / t]; } return; } if (d.pan || S.directArrival && body.dataset.arrival !== "site_selection") return; if (sizing) { if (grips.tap(p)) planForm(); return; } if (moving) { planAt(...tile(p)); return; } const [x, y] = mode === "look" || mode === "army" ? tile(p) : aim(p); if (mode === "army") { C.tap(p, x, y); /* he has somebody chosen again: the card makes room for their panel */ if (C.sel.size && !$("#card").hidden) choose(null); wake(1500); } else if (mode === "build") { const has = stackOf(x, y), b0 = has[has.length - 1]; if (b0 && !plan && isBuilding(b0.type) && canStand(piece, x, y) && canStand(piece, x, y) !== "land") { /* a tap on something he has built opens it, in Build too */ shapeAnchor = null; setMode("look"); choose({ x: b0.x, y: b0.y }); return; } if (TYPES[piece].paint && shape !== "free") { if (!shapeAnchor) { shapeAnchor = [x, y]; S.ghost({ type: piece, tiles: [[x, y]], rot, level: 1, height: tall, ok: !canStand(piece, x, y) }); hintLine(shape === "square" ? "First corner set. Tap the opposite corner (or drag) to mark the square." : shape === "ring" ? "Center set. Tap the rim (or drag) to mark the ring." : "Start set. Tap the end tile (or drag) to mark the line."); wake(); return; } const f = shapeTiles(shapeAnchor, [x, y]), up = laidOn(f.tiles), active = activeTilesOf(up); shapeAnchor = null; confirmBulkBuild(up, active, f.say); wake(); return; } if (placeAt(x, y)) { if (navigator.vibrate) navigator.vibrate(8); } if (e.pointerType !== "mouse") noGhost(); else ghostAt(p); } else if (mode === "remove") { const q = stackOf(x, y), top = q[q.length - 1]; if (top && !removeOk) brushAsk(top); else if (removeAt(x, y) && navigator.vibrate) navigator.vibrate(8); } else { const now = performance.now(); if (now - lastTap < 300) { lastTap = 0; goTo(...S.pick(p[0], p[1]), clamp(S.cam.z * 2.4, 6, 70), .5); return; } lastTap = now; tapLook(p, x, y); } };
  cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end); cv.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !down) S.ghost(null); }); cv.addEventListener("contextmenu", (e) => e.preventDefault()); cv.addEventListener("wheel", (e) => { e.preventDefault(); fly = null; const p = at(e); zoomAt(p[0], p[1], S.cam.z * Math.exp(-e.deltaY * (e.ctrlKey ? .012 : .0016))); }, { passive: false });
  const full=$("#fullscreen"), root=document.documentElement;
  if(document.fullscreenEnabled && root.requestFullscreen && document.exitFullscreen){
    full.hidden=false;
    const syncFull=()=>{
      const active=document.fullscreenElement===root;
      full.dataset.n=active?"Exit full screen":"Full screen";
      full.setAttribute("aria-label",full.dataset.n);
      full.setAttribute("aria-pressed",String(active));
      $("#side").removeAttribute("data-open");$("#more").setAttribute("aria-expanded","false");
      requestAnimationFrame(size);
    };
    document.addEventListener("fullscreenchange",syncFull);
    full.onclick=async()=>{
      try{if(document.fullscreenElement)await document.exitFullscreen();else await root.requestFullscreen();}
      catch{toast("Full screen is unavailable in this browser view.",3600);}
    };
  }
  $("#walk").onclick = () => walkHim(); $("#more").onclick = () => { const o = $("#side").toggleAttribute("data-open"); $("#more").setAttribute("aria-expanded", String(o)); }; $("#zin").onclick = () => goTo(S.cam.x, S.cam.y, clamp(S.cam.z * 1.8, Z.min, Z.max), .35); $("#zout").onclick = () => goTo(S.cam.x, S.cam.y, clamp(S.cam.z / 1.8, Z.min, Z.max), .35); $("#fit").onclick = () => { choose(null); const z = fitZoom(), f = reach(), d = f.u + 22 / z; goTo(2500 + S.right[0] * d + S.fwd[0] * f.v, 2500 + S.right[2] * d + S.fwd[2] * f.v, z, 1.4); }; $("#home").onclick = goHome; $("#turn").onclick = () => turnView(1); $("#sky").onclick = $("#when").onclick = skySheet; $("#alarm").onclick = toFire; /* with a mouse, every round button says what it does */ for (const b of document.querySelectorAll("#side .ib")) b.title = b.getAttribute("aria-label"); $("#show").onclick = showTown; if (prefs.music === null) prefs.music = !!prefs.sound; /* one tap turns both on; the same button then opens the switches and volumes */ $("#sound").onclick = async () => { if (!sound.on && !music.on) await hearIt(prefs.sound || !prefs.music, prefs.music || !prefs.sound); soundSheet(); }; $("#sound").setAttribute("aria-pressed", String(prefs.sound || prefs.music)); if (prefs.sound || prefs.music) addEventListener("pointerup", (e) => { if (!sound.on && !music.on && !e.target.closest("#sound")) hearIt(!!prefs.sound, !!prefs.music); }, { once: true, capture: true }); $("#saved").onclick = saveSheet; $("#towns").onclick = townSheet; $("#undo").onclick = () => undo(false); $("#sheet-x").onclick = () => $("#sheet").close(); $("#sheet").addEventListener("click", (e) => { if (e.target === $("#sheet")) $("#sheet").close(); });
  for (const b of document.querySelectorAll("#dock [data-m]")) b.onclick = () => setMode(b.dataset.m); for (const b of document.querySelectorAll("#shape button")) b.onclick = () => { shape = b.dataset.s; shapeAnchor = null; S.ghost(null); toolsNow(); hintLine(); }; $("#lower").onclick = () => { tall = Math.max(1, tall - 1); toolsNow(); }; $("#higher").onclick = () => { tall = Math.min(8, tall + 1); toolsNow(); }; $("#rot").onclick = spin; $("#brush").onclick = () => { brush = brush === 1 ? 3 : brush === 3 ? 5 : 1; $("#brush").textContent = "Brush " + brush; };
  addEventListener("keydown", (e) => { if (W.campaign?.passage || body.dataset.arrival || timberWatch || $("#plate-view")?.open || $("#sheet").open || e.target.closest && e.target.closest("input,textarea")) return; const k = e.key.toLowerCase(); if ((e.ctrlKey || e.metaKey) && k === "z") { e.preventDefault(); undo(e.shiftKey); } else if (k === "r") { if (plan || mode === "build") spin(); else if (chosen && stackOf(chosen.x, chosen.y).some((b) => isBuilding(b.type))) toast("A building can't be turned once it stands. Take it down and build it again."); } else if (k === "enter" && (plan ? !(e.target.closest && e.target.closest("#card")) : mode === "build" && (e.target === body || e.target === cv || e.target.closest && e.target.closest("#pieces [aria-pressed=true]")))) { /* once to see it on the land, once more to build it. Held down, it does neither again */ e.preventDefault(); if (!e.repeat) { if (plan) buildPlan(); else putHere(); } } else if (k === "/" && mode === "build" && menu && !plan) { e.preventDefault(); menu.look(true); } else if (k === "escape") { if (plan) unplan(); else if (menu && menu.seek) menu.look(false); else { choose(null); setMode("look"); } } else if (k === "q" || k === "e") turnView(k === "q" ? 1 : -1); else if (k === "+" || k === "=") $("#zin").click(); else if (k === "-") $("#zout").click(); else if (e.altKey && e.shiftKey && k === "d" && isDevMode(location, mine && mine.storage)) { e.preventDefault(); defenseRatingSheet(); } else if (WAY[k] && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target.closest && e.target.closest("#tray,#card,#army,select,[role=tablist]") && k.startsWith("arrow"))) { e.preventDefault(); steer(k); } });
  /* the arrows and W A S D move the picture for as long as they are held, and the building he is placing by one tile */ addEventListener("keyup", (e) => { keysDown.delete(e.key.toLowerCase()); }); addEventListener("blur", () => keysDown.clear());
  $("#mapwrap").onclick = mapSheet; $("#way").onclick = goHome;
  addEventListener("storage", (e) => { if (e.key && e.key.startsWith("prometheus.mythos.fort.v1") && mine.adopt()) { mine.merge(W.sharedJoseph); takeMine(true); S.renew(); L.paint(me, 0, 0, PLOT, PLOT, false); L.tTiles.needsUpdate = L.tField.needsUpdate = L.tFar.needsUpdate = true; S.dirty = true; panel(); toast("Your fort changed in another window. This one now shows it."); } }); document.addEventListener("visibilitychange", () => { sound.hush(document.hidden); if (!document.hidden) { last = 0; wake(); queueFrame(); } });
}
/* a tap looks for the piece whose picture is under the finger, not only its foot */
/* his town, filmed by itself (show.js). One tap starts it with the current sound setting, and a tap anywhere stops it */
let film = null; async function showTown() { if (film || stroll || enteringWalk) return; choose(null); setMode("look"); const townName = (C && C.R.called) || me.name, other = L.plots.filter((p) => p !== me && (W.towns[p.owner] || []).length > 50).map((p) => ({ name: p.name, heart: p.heart, town: W.towns[p.owner] })); const clock = prefs.clock; film = new Show({ S, el, root: body, by: townName === me.name ? "Joseph" : townName, hold: (on) => { prefs.clock = on ? "film" : clock; fly = null; hourAim = null; vel = [0, 0]; if (!on) S.lampDirty = true; }, done: () => { film = null; labels(); wake(3000); } }, script({ name: townName, heart: me.heart, town: W.towns.joseph }, other, innerWidth, innerHeight)); wake(4000); }
// The camera can follow a merchant only on the home half of the route.
let trail = null;
function trailTo(owner,go=true){
  const row=W.merchant?.(owner),pos=row?.position;
  if(!pos){trail=null;W.openAtlas?.(owner);return;}
  if(go){setMode("look");goTo(pos.x,pos.y,pos.sea?42:65,1.6);trail=owner;}
  caravanCard(owner);
}
function caravanCard(owner){
  const row=W.merchant?.(owner);
  if(!row?.position){trail=null;choose(null);return;}
  choose(null);voice.hush();
  const card=$("#card"),on=trail===owner;
  card.replaceChildren(el("div",{class:"r"},
    detailArtNode(el,{entity: "trade_caravan",label:row.name,manifest:getLoadedManifest()}),
    el("div",{},el("h3",{},row.name,el("small",{},row.subtitle)),el("p",{},row.statusLabel)),
    closeX(()=>{trail=null;choose(null);})),
    el("div",{class:"acts"},act(on?"Stop following":"Follow",()=>{
      if(on){trail=null;caravanCard(owner);}else trailTo(owner);
    }),act("Open Atlas",()=>{trail=null;choose(null);W.openAtlas(owner);},"go")));
  card.hidden=false;wake(3000);
}
/* the raiders' camp (lair.js): who sits there, what of his they have, and how it would go */
function lairCard() {
  const R = C.R, D = R.lair, Q = R.pact; if (!D || !D.on) return; choose(null); voice.hush(); const M = D.men(), n = (u) => M.filter((m) => m.u === u).length, mineL = R.mine().filter((m) => !m.inn && m.hp > m.max * .35), card = $("#card"), odds = D.odds(mineL, might), who = [["chief", "a chief"], ["raider", "raider"], ["hunter", "archer"]].map(([u, w]) => (n(u) ? (u === "chief" ? w : plural(n(u), w)) : "")).filter(Boolean), calm = Q.still(), again = () => lairCard(), left = (r) => { const m = Math.ceil((r.at + Q.long(r) - Date.now()) / 6e4); return m < 2 ? "a minute" : `${m} minutes`; };
  const r = Q.run, cart = !r ? "" : r.st === "load" ? "Your people are loading the cart." : r.st === "go" ? `The cart will be there in ${left(r)}.` : r.st === "there" ? "The cart is there. They are carrying everything in." : r.back ? `They turned the cart back. It will be home in ${left(r)}.` : `The cart will be home in ${left(r)}.`, v = Math.round(Q.trust);
  const gift = (k, name, say) => { const no = Q.why(k), need = Q.need(k), short = typeof no === "object" ? no : null; return el("button", { type: "button", class: "gift", "data-k": k, disabled: !!no, onclick: () => { const w = Q.send(k); if (w && typeof w === "string") toast(w, 4000); again(); } }, el("b", {}, name), el("small", {}, short ? "Your stores don't hold enough" : say), faces.bill(need, { short: (g) => !!(short && short[g]) }), el("em", {}, `+${Math.round(Q.worth(k))}`)); };
  card.replaceChildren(...[el("div", { class: "r camp" }, detailArtNode(el, { entity: "raider_camp", label: calm ? "Your neighbors' camp" : "Raiders' camp", manifest: getLoadedManifest() }), el("div", {}, el("h3", {}, calm ? "Your neighbors' camp" : "Raiders' camp", el("small", {}, C.wayTo(D).replace(" of your town", ""))), el("p", {}, ((t) => `${t[0].toUpperCase()}${t.slice(1)}.${calm ? "" : " Raids set out from here."}`)(who.length > 1 ? who.slice(0, -1).join(", ") + " and " + who[who.length - 1] : who[0] || "nobody"))), closeX(() => choose(null))),
    el("div", { class: "meters trust" }, el("div", { class: "meter" + (v < 25 ? " bad" : v < 50 ? " mid" : "") }, el("span", {}, "Trust"), el("i", { role: "img", "aria-label": `Trust ${v} of 100` }, el("u", { style: `width:${v}%` })), el("b", {}, String(v)))), el("p", { class: "says" }, Q.says()),
    el("p", { class: "how" }, "Help them"), cart ? el("div", { class: "how" }, el("p", { class: "hint" }, cart), r.st === "load" ? el("button", { type: "button", class: "tog", onclick: () => { Q.stop(); again(); } }, "Call it off") : el("button", { type: "button", class: "tog", onclick: () => C.toCart() }, "See it")) : el("div", { class: "gifts" }, gift("food", "Food", `For the ${Q.heads()} who live there`), gift("cold", "For the cold", seasonAt(Date.now()) === "winter" ? "Worth twice as much in winter" : "Firewood and warm clothes"), gift("healer", "A healer", Q.ill() ? "Somebody there is ill" : "With medicine")),
    el("div", { class: "how" }, el("p", { class: "hint" }, Q.keep ? "Your steward sends a cart when trust falls under 60 and your stores can spare it." : "Trust sinks a little every day."), el("button", { type: "button", class: "tog", "aria-pressed": String(!!Q.keep), onclick: () => { Q.keep = Q.keep ? 0 : 1; C.keep(); again(); } }, "Keep sending what they need")),
    Object.keys(D.hoard).length ? el("p", { class: "how" }, "What they have taken") : "", Object.keys(D.hoard).length ? el("div", { class: "how load" }, faces.bill(D.hoard)) : "",
    el("p", {}, D.looks() + " " + (!mineL.length ? "" : calm ? "To attack them now would break the peace, and cost 60 trust." : `${odds}${v >= 25 ? " It would cost 60 trust." : " Take it and everything here is yours, and there are no raids for a good while."}`)),
    el("div", { class: "acts" }, act(calm ? "Break the peace" : "Attack with everyone", (e) => { const b = e.currentTarget; if (calm && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Tap again to attack"; return; } C.storm(mineL.map((m) => m.id)); setMode("army"); C.pick(mineL.map((m) => m.id)); if (v < 25) toast(`${plural(mineL.length, "soldier")} march on the camp.`, 3600); }, calm ? "" : "go", !mineL.length), calm ? null : act("Choose who goes", () => { setMode("army"); toast("Choose your soldiers, then tap the camp.", 4200); }, "", !mineL.length))].filter(Boolean)); card.hidden = false; wake(2500);
}
function tapLook(p, x, y) { if(planting!==null){markPlanting(x+.5,y+.5);return;} if (liveUI && liveUI.isPickingClearing && liveUI.isPickingClearing()) { liveUI.previewClearingAt(x, y); return; } if (S.camp && liveUI?.tapWagon?.(...S.pick(p[0], p[1]))) { if (navigator.vibrate) navigator.vibrate(6); return; } if (C.R.spells && C.R.spells.sky.aim) { stormCard(x + .5, y + .5); return; } const envoy = C.R.envoys && C.R.envoys.under(p); if (envoy && visit.envoy(envoy)) { if (navigator.vibrate) navigator.vibrate(6); return; } const guest = C.T.guests && C.T.guests.under(p); if (guest) { const q = C.R.traders.list().find((v) => v.who === guest); if (q.st === "here") C.bazaar.open(guest); else C.bazaar.road(C.R.traders.list()); if (navigator.vibrate) navigator.vibrate(6); return; } const van = W.merchantUnder?.(p); if (van) { trailTo(van.key || van.owner, false); if (navigator.vibrate) navigator.vibrate(6); return; } { const D = C.R.lair; if (D && D.on && S.cam.z > 5 && Math.hypot(x + .5 - D.x, y + .5 - D.y) < 4.4) { lairCard(); if (navigator.vibrate) navigator.vibrate(6); return; } }  const m = C.under(p, 0); if (m && m.u === "lord" && S.cam.z > 5) { lordCard(); if (navigator.vibrate) navigator.vibrate(6); return; } if (m && S.cam.z > 5 && visit.open(m.u)) { if (navigator.vibrate) navigator.vibrate(6); return; } if (m && S.cam.z > 9) { setMode("army"); C.pick([m.id]); return; } const who = folk.under(p); if (who) { folk.show(who); if (navigator.vibrate) navigator.vibrate(6); return; } const lies = visit.stoneAt(p); if (lies) { visit.grave(lies); return; } const heap = C.R.haul && C.R.haul.heaps.filter((h) => Math.hypot(h.x - x - .5, h.y - y - .5) < 1.1).sort((a, b) => Math.hypot(a.x - x - .5, a.y - y - .5) - Math.hypot(b.x - x - .5, b.y - y - .5))[0]; if (heap && C.inspectHeap && C.inspectHeap(heap)) { if (navigator.vibrate) navigator.vibrate(6); return; } const at = pieceAt(p, x, y); if (at) choose(at); else if (S.cam.z > 7 && !C.R.free && C.R.spells && C.R.fellers && C.R.fellers.W.near(x + .5, y + .5, 2.6, Date.now(), true).length) woodCard(x + .5, y + .5); else { choose(null); if (S.cam.z < 3) { const t = L.plotAt(x, y); if (t) goTo(t.heart[0], t.heart[1], 14); } } }
/* what stands under his finger: the piece whose picture he touches, not only its foot */
function pieceAt(p, x, y) { /* a stretch that is marked out or half laid can be tapped as well */ if (S.cam.z > 7) for (let d = 0; d < 3; d++) { const u = Math.round(x - S.fwd[0] * d * .7), v = Math.round(y - S.fwd[2] * d * .7); if (C.R.layAt(u, v)) return { x: u, y: v }; } const w = S.wallUnder(p[0], p[1]); const near = []; for (let d = 0; d <= 3; d++) { const u = Math.round(x - S.fwd[0] * d * .9), v = Math.round(y - S.fwd[2] * d * .9); near.push([u, v, d]); } for (const [u, v, d] of near.reverse()) { const n = L.name(u, v); if (!n || isSurface(n) || n === "wall") continue; const h = TYPES[n].link === "wall" ? 2 : isBuilding(n) ? .75 : TYPES[n].flora ? 1 : .3; const f = S.project(u + .5, L.heightAt(u + .5, v + .5), v + .5), top = f[1] - (h * S.cp + .4) * S.cam.z; if (Math.abs(p[0] - f[0]) < .62 * S.cam.z && p[1] > top && p[1] < f[1] + .5 * S.cam.z) { if (w && w[2] < d) break; return { x: u, y: v }; } } if (w && S.cam.z > 7) return { x: w[0], y: w[1] }; return S.cam.z > 7 && L.name(x, y) ? { x, y } : null; }
/* with nobody chosen a tap in the Army opens what stands there, as in Look: the soldiers' panel steps aside for its card and comes back when it is closed. Bare ground and streets stay what they are there. Returns false when there was nothing to open or to close */
function lookFromArmy(p, x, y) { const D = C.R.lair; if (D && D.on && S.cam.z > 5 && Math.hypot(x + .5 - D.x, y + .5 - D.y) < 4.4) { lairCard(); return true; } const at = pieceAt(p, x, y), n = at && (C.R.layAt(at.x, at.y) ? "site" : L.name(at.x, at.y)); if (at && n && !["road", "street", "plaza", "meadow", "bridge", "moat"].includes(n)) { if (navigator.vibrate) navigator.vibrate(6); choose(at); return true; } if ($("#card").hidden) return false; choose(null); return true; }
/* every town and the coast in one view, clear of the buttons on the right: how far the towns reach across the screen, whichever way it is turned */
const reach = () => { if (!S.right) S.view(); let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of L.plots) { const dx = p.center[0] - 2500, dy = p.center[1] - 2500, u = dx * S.right[0] + dy * S.right[2], v = dx * S.fwd[0] + dy * S.fwd[2]; a = Math.min(a, u - 540); b = Math.max(b, u + 540); c = Math.min(c, v - 760); d = Math.max(d, v + 560); } return { u: (a + b) / 2, v: (c + d) / 2, w: b - a, h: d - c }; };
const fitZoom = () => { const r = reach(); return Math.min((innerWidth - 84) / r.w, (innerHeight - 170) / (r.h * .86)); };
function size() { const vv = window.visualViewport, w = Math.max(1, Math.round((vv && vv.width) || innerWidth)), h = Math.max(1, Math.round((vv && vv.height) || innerHeight)); S.resize(w, h, pixels(level(), devicePixelRatio || 1, TEST || prefs.quality !== "auto" ? 1 : (S.eye ? D.street : D).thin)); wake(); }
/* which of the detail levels is in use: his choice, or what this device has shown it can do. A test always draws the same */ function level() { return TEST ? 5 : levelOf(prefs.quality, (S && S.eye ? D.street : D).level); } /* a canvas that changes its size waits until all that was ordered for it is painted, and the page with it. So it is done when nothing is under way (loop) */ let due = false, flight = null; function finely() { if (TEST) { S.detail(LEVELS[level()]); size(); } else { due = true; wake(); } }

/* ---------- the clock ---------- */
const hourNow = () => { if (prefs.clock === "real") { const d = new Date(); return d.getHours() + d.getMinutes() / 60; } return prefs.hour; };
let last = 0, rested = true, frames = [], hourAim = null, tick = 0, reel = null; /* reel: the film, while he watches it again */
let nextFrame = null;
function queueFrame(){
  if (TEST || document.hidden || !W?.advanceKingdoms || nextFrame !== null) return;
  nextFrame=requestAnimationFrame(loop);
}
function loop(now) {
  nextFrame=null;
  if (document.hidden || TEST) return; queueFrame(); if (reel) { last = 0; return; } const idle = now > busyUntil && !fly && !C?.stir; if (last && now - last < (idle ? 30 : GAP)) return; flight = flight || new Underway(S.renderer.getContext()); if (!flight.free(due || (S.eye ? D.street : D).behind ? 1 : 2, now)) return; if (due) { due = false; S.detail(LEVELS[level()]); size(); } const dt = last ? Math.min(.1, (now - last) / 1000) : .016; const raw = last ? now - last : 16; last = now;
  if (timberWatch) {timberWatch.frame(dt); wake(500);}
  if (W.advanceKingdoms?.()) return;
  if(W.campaign.passage){fly=null;trail=null;withHim=false;vel=[0,0];keysDown.clear();wake(300);}
  if (film) { film.step(dt); wake(600); }
  /* the low look of the arrival goes as softly as it came, and after it the land tilts with his nearness again */ if (S.cam.low && !S.directArrival) { S.cam.lowK = Math.max(0, (S.cam.lowK ?? 1) - dt / 3); if (!S.cam.lowK) S.cam.low = 0; S.view(); wake(400); }
  S.toZ = fly ? fly.b.z : 0; /* where a flight ends, so that the picture for it can be painted on the way (still.js) */
  if (fly) { fly.t += dt / fly.d; const t = Math.min(1, fly.t), s = t * t * (3 - 2 * t), A = fly.a, B = fly.b; const lz = Math.log(A.z), le = Math.log(B.z), dist = Math.hypot(B.x - A.x, B.y - A.y), dip = Math.log(Math.max(1, dist * Math.min(A.z, B.z) / innerWidth * .9)); S.cam.z = Math.exp(lz + (le - lz) * s - dip * Math.sin(Math.PI * s)); S.cam.x = A.x + (B.x - A.x) * s; S.cam.y = A.y + (B.y - A.y) * s; if (t >= 1) fly = null; } else if (trail) { const pos=W.merchant(trail)?.position; if (pos) { const q=[pos.x,pos.y]; S.cam.x += (q[0] - S.cam.x) * Math.min(1, dt * 3); S.cam.y += (q[1] - S.cam.y) * Math.min(1, dt * 3); wake(1500); } else trail = null; }
  else if (keysDown.size && !$("#sheet").open) { let u = 0, v = 0; for (const k of keysDown) { u += WAY[k][0]; v += WAY[k][1]; } const n = dt * 900 / (Math.hypot(u, v) || 1); if (u || v) panBy(-u * n, v * n); wake(300); }
  else if (Math.abs(vel[0]) + Math.abs(vel[1]) > .012) { const k = Math.exp(-dt * 4.2); panBy(vel[0] * dt * 1000, vel[1] * dt * 1000); vel = [vel[0] * k, vel[1] * k]; } if (S.turnTo !== undefined) { const d = S.turnTo - S.cam.yaw; if (Math.abs(d) < .004) { S.cam.yaw = S.turnTo; S.turnTo = undefined; } else { S.cam.yaw += d * Math.min(1, dt * 9); wake(300); } }
  if (hourAim !== null) { let d = ((hourAim - S.hour) % 24 + 24) % 24; if (d > 12) d -= 24; if (Math.abs(d) < .02) { S.hour = hourAim; hourAim = null; } else S.hour = (S.hour + d * Math.min(1, dt * 2.6) + 24) % 24; wake(200); } else if (prefs.clock === "slow") { S.hour = (S.hour + dt * 24 / DAY) % 24; prefs.hour = S.hour; } else if (prefs.clock === "real") S.hour = hourNow(); S.tempo = hourAim !== null ? "hold" : prefs.clock;
  if (tick % 20 === 0) { stormChip(); fireChip(); } beaconLight(); if (C.R.fires && C.R.fires.on) wake(400); if (sound.on && tick % 24 === 0) listen(); if (music.on && tick % 12 === 0) score();
  if (stroll) { try { stroll.frame(dt); } catch (_) { try { stroll.leave(); } catch (__) {} stroll = null; delete document.body.dataset.stroll; if (S) S.eye = null; toast("Street view could not start. Returned to map.", 4200); } } S.called = C.R.spells && C.R.spells.sky.weather(); C.R.hour = S.hour; C.R.cold = S.season && S.season[3] > .5; C.R.chill = chillOf(S.season); if (C.R.hearths) S.hearth = C.R.hearths.smoke(); if ((turnIn -= dt) < 0) { turnIn = 4; turnSeason(); } C.R.rain = S.storm.rain; C.R.mud = S.storm.wet; C.stir = C.frame(dt, Math.min(.5,raw/1000) * (W.campaign.passage ? W.voyage.speed : townSpeed)); if (S.storm.busy) wake(500); if (sites.frame()) wake(400); const t0 = performance.now(); S.frame(dt); const cpu = performance.now() - t0; if ((faces.line.length || !faces.ready) && !fly && tick % 3 === 0) { faces.next(); wake(300); } if (cpu < 7) S.ahead(idle ? 6 : 3); flight.sent(now); if (fieldLive && tick % 20 === 0) fieldLive(); if (++tick % 3 === 0 || !idle) { labels(); if (tick % 2 === 0) { miniView(); whenIs(); } } siteTags(); frames.push([raw, cpu]); if (frames.length > 240) frames.shift(); if (perf) perfLine();
  /* keep the motion even: detail.js decides how finely to draw, and remembers it for this device */ if (prefs.quality === "auto" && !TEST) { const Q = S.eye ? D.street : D, n = Q.shown(raw, now + wall, idle || rested); if (n !== null) { prefs[S.eye ? "street" : "detail"] = Q.save(); keepPrefs(); finely(); } } rested = idle;
}

/* ---------- the little map ---------- */
let miniBase = null, nearBase = null, miniDirty = true, miniSeason = "";
const mapSeason = () => { const i = S && S.seasonTo ? S.seasonTo.indexOf(1) : 1; return SEASONS[i < 0 ? 1 : i]; };
function landPic(N, season = mapSeason()) { const c = el("canvas", { width: N, height: N }), g = c.getContext("2d"), im = g.createImageData(N, N), k = 5000 / N; for (let j = 0, i4 = 0; j < N; j++) for (let i = 0; i < N; i++, i4 += 4) { const x = (i + .5) * k, y = (j + .5) * k, h = L.heightAt(x, y), f = L.forestAt(x, y), s = clamp((L.heightAt(x - 14, y - 14) - L.heightAt(x + 14, y + 14)) * .018, -.35, .35); let r = 112, e = 118, b = 68; if (h < -1.2) { const d = clamp((-1.2 - h) / 5, 0, 1); r = 62 - 36 * d; e = 92 - 46 * d; b = 104 - 38 * d; } else { if (h < 1.2 && x + y > 7400) { r = 176; e = 156; b = 118; } r += (50 - r) * f; e += (68 - e) * f; b += (40 - b) * f; if (h > 45) { const t = clamp((h - 45) / 40, 0, 1); r += (132 - r) * t; e += (124 - e) * t; b += (112 - b) * t; } if (h > 118) { const t = clamp((h - 118) / 24, 0, 1); r += (222 - r) * t; e += (227 - e) * t; b += (235 - b) * t; } } [r, e, b] = seasonTint(r, e, b, h, f, season); im.data[i4] = r * (1 + s); im.data[i4 + 1] = e * (1 + s); im.data[i4 + 2] = b * (1 + s); im.data[i4 + 3] = 255; } g.putImageData(im, 0, 0); g.lineWidth = 1.6; g.strokeStyle = "#e6cf9c"; for (const r of W.index.highways) { g.beginPath(); r.forEach((p, i) => i ? g.lineTo(p[0] / k, p[1] / k) : g.moveTo(p[0] / k, p[1] / k)); g.stroke(); } return { c, g, k, N }; } function mini() { nearBase = null; miniSeason = mapSeason(); miniBase = landPic(256, miniSeason); bigBase = null; miniDirty = true; }
function miniDraw() { miniDirty = false; nearBase = null; mapMarks(miniBase); } function mapMarks(M, z = 1) { const { c, N, k } = M, o = M.o = M.o || el("canvas", { width: N, height: N }), g = o.getContext("2d"); g.drawImage(c, 0, 0); for (const p of L.plots) { g.strokeStyle = p.color; g.lineWidth = (p === me ? 2.4 : 1.6) * z; g.strokeRect(p.x0 / k, p.y0 / k, PLOT / k, PLOT / k); g.fillStyle = "#fff3d6"; for (const b of W.towns[p.owner] || []) g.fillRect(b.x / k - .4, b.y / k - .4, .9, .9); } /* where the Beacon burns (wonder.js) */ if (C && C.R.wonder && C.R.wonder.stage() >= WONDER.LAST) { const [bx, by] = C.R.wonder.middle(); g.fillStyle = "#ffd977"; g.beginPath(); g.arc(bx / k, by / k, 1.6 * z, 0, 7); g.fill(); } if (C && C.R.lair && C.R.lair.on) { const D = C.R.lair; g.fillStyle = D.mood > 1 ? "#e9e2cf" : D.mood ? "#e0a03a" : "#e8402a"; g.strokeStyle = "#20100a"; g.lineWidth = 1; g.beginPath(); g.arc(D.x / k, D.y / k, 2.6 * z, 0, 7); g.fill(); g.stroke(); } }
/* the season, the hour and what falls from the sky, under the small map; a tap opens what sets them */
const weatherOf = (S) => { const st = S.storm, cold = S.season ? S.season[3] : 0; return S.weatherOn !== false && cold > .5 ? "snow" : st.strike || st.rain > .8 ? "storm" : st.rain > .08 ? "rain" : ""; };
const partOf = (h) => { const q = Math.floor(h + .02) % 24; return q === 12 ? "noon" : q === 0 ? "midnight" : `${q % 12} ${q < 12 ? "am" : "pm"}`; }; let whenSaid = ""; function whenIs() { const i = S.seasonTo.indexOf(1), s = SEASONS[i < 0 ? 1 : i], name = s[0].toUpperCase() + s.slice(1), w = weatherOf(S), t = `${partOf(S.hour)}${w ? ", " + w : ""}`; if (name + t !== whenSaid) { whenSaid = name + t; $("#when").replaceChildren(el("b", {}, name+" · "+townSpeed+"×"), el("span", {}, t)); $("#when").setAttribute("aria-label", `${name}, ${t}. Town speed ${townSpeed}×, hour, season and weather`); } (dusk = dusk || sunAndMoon()).see(S.hour); }
/* the sun and moon switch under it (daynight.js): it sets the hour as the slider does, and the time goes on from there, or stands, as he had it */ let dusk = null; const sunAndMoon = () => { const to = (h, quick) => { prefs.clock = after(prefs.clock); prefs.hour = h; if (quick) { hourAim = null; S.hour = h; } else hourAim = h; keepPrefs(); wake(6000); whenIs(); }; return new DayNight({ el, into: $("#top"), base: BASE, hour: () => S.hour, turn: (h) => to(h, true), go: (h) => to(h, false), calm: still, cue: (way) => sing(sound, way), veil: (on) => { S.veil = on ? S.veil || 1 : 0; } }); };
// Local chart near home. A separate bitmap keeps the global map and
// click coordinates unchanged. Never magnify the global one-pixel town.
function localMap(c) {
  const n = c.width, g = c.getContext("2d"), [x,y] = townFocus();
  const span = 1040, k = span/n, cx = me.center[0], cy = me.center[1];
  if (!nearBase) {
    const plate = el("canvas", {width:n,height:n}), b = plate.getContext("2d");
    const land = b.createImageData(n,n);
    for (let j=0,i=0;j<n;j++) for(let u=0;u<n;u++,i+=4) {
      const X=cx+(u-n/2)*k, Y=cy+(j-n/2)*k;
      const h=L.heightAt(X,Y), f=L.forestAt(X,Y);
      const color=h< -1.2 ? h< -5 ? [23,57,74] : [53,109,116]
        : h< -.25 ? [187,163,112] : [135-82*f,137-58*f,81-36*f];
      land.data.set([...color,255],i);
    }
    b.putImageData(land,0,0); b.translate(n/2,n/2); b.scale(1/k,1/k); b.translate(-cx,-cy);
    b.strokeStyle="#c9ae79"; b.lineWidth=1.4*k;
    for(const path of W.index.highways){
      b.beginPath(); path.forEach(([x,y],i)=>i?b.lineTo(x,y):b.moveTo(x,y)); b.stroke();
    }
    b.strokeStyle="#efd091bb"; b.strokeRect(me.x0,me.y0,PLOT,PLOT);
    for(const block of W.towns.joseph) {
      b.fillStyle=block.type==="wall"?"#402f23":"#ffefba";
      b.fillRect(block.x-k,block.y-k,2*k,2*k);
    }
    nearBase=plate;
  }
  g.setTransform(1,0,0,1,0,0);g.drawImage(nearBase,0,0);
  g.translate(n/2,n/2);g.rotate(S.cam.yaw);g.drawImage(nearBase,-n/2,-n/2);
  const dot=(X,Y,r,fill,line)=>{
    g.beginPath();g.arc((X-cx)/k,(Y-cy)/k,r,0,Math.PI*2);
    g.fillStyle=fill;g.fill();g.lineWidth=2.5;g.strokeStyle=line;g.stroke();
  };
  dot(x,y,5,"#ffca61","#432914");
  dot(S.cam.x,S.cam.y,10,"#fff2","#fff");
}
const miniK = 1 / 1.36;
function miniView() {
  const mc = $("#mini");
  if (!miniBase || !mc || body.dataset.arrival) return;
  if (!mc.width || !mc.height) { mc.width = 208; mc.height = 208; }
  if (mapSeason() !== miniSeason) mini();
  if (miniDirty) miniDraw();
  const local = S.cam.z >= 2 && Math.hypot(S.cam.x-me.center[0],S.cam.y-me.center[1]) < 442;
  if (local) localMap(mc);
  else mapInto(mc,miniBase,miniK);
  homeward();
}
function mapInto(c, M, K) { const g = c.getContext("2d"), n = c.width, H = M.N / 2; g.setTransform(1, 0, 0, 1, 0, 0); if (M === miniBase) { g.fillStyle = "#8d969c"; g.fillRect(0, 0, n, n); } else g.clearRect(0, 0, n, n); g.translate(n / 2, n / 2); g.rotate(S.cam.yaw); const s = n * K / M.N; g.scale(s, s); g.translate(-H, -H); g.drawImage(M.o, 0, 0); const k = M.k; const pt = (a, b) => [(S.cam.x + S.right[0] * a * S.hw + S.fwd[0] * b * S.hd) / k, (S.cam.y + S.right[2] * a * S.hw + S.fwd[2] * b * S.hd) / k]; g.strokeStyle = "#fff"; g.lineWidth = 2.2 * n / 208 / s; g.beginPath(); const q = [pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1)]; if (S.hw / k < 4 * M.N / 256) { g.arc(S.cam.x / k, S.cam.y / k, 4.5 * M.N / 256, 0, 7); } else { q.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); } g.stroke(); }
/* the map in the sheet (map.js): a tap on the little one opens it */
let bigBase = null; async function mapSheet() { const V = await import("./map.js"); homeward.V = V; bigBase = bigBase || landPic(512); mapMarks(bigBase, 2); const D = C.R.lair, H = C.R.hero, list = V.places({ town: { name: C.R.called, at: townFocus() }, lord: H && !H.away ? [H.x, H.y] : null, others: L.plots.filter((p) => p !== me).map((p) => { const bare = (W.towns[p.owner] || []).length < 50; return { id: p.owner, name: p.name, at: bare ? p.center : p.heart, bare }; }), camp: D && D.on ? { at: [D.x, D.y], calm: C.R.pact && C.R.pact.still() } : null }); sheet("map", "The land", ...V.mapNodes({ el, list, yaw: S.cam.yaw, k: 1 / 1.3, draw: (c) => mapInto(c, bigBase, 1 / 1.3), go: (x, y, near) => { $("#sheet").close(); choose(null); goTo(x, y, near ? clamp(S.cam.z, 26, 60) : Math.max(S.cam.z, 9), 1.2); } })); }
/* nothing of his town in the picture any more: a button at the edge points the way */
let wayAt = ""; function homeward() { const V = homeward.V, b = $("#way"); if (!V) { if (!homeward.asked) { homeward.asked = true; import("./map.js").then((m) => { homeward.V = m; }); } return; } const [x,y]=me.used || townFocus(); const q = plan || S.eye || film || body.dataset.stroll ? null : V.wayHome({ box: me.used || [x - 4, y - 4, x + 4, y + 4], cam: [S.cam.x, S.cam.y], project: (x, y) => S.project(x, L.heightAt(x, y), y), w: innerWidth, h: innerHeight, pad: innerWidth < 760 ? [190, 70, mode === "look" ? 150 : 90 + ($("#tray").offsetHeight || $("#army")?.offsetHeight || 0)] : [120, 110, 170] }), key = q ? [q.x, q.y, q.turn * 20].map(Math.round).join() : ""; if (key === wayAt) return; wayAt = key; b.hidden = !q; if (!q) return; b.style.left = q.x + "px"; b.style.top = q.y + "px"; b.firstElementChild.style.transform = `rotate(${q.turn}rad)`; b.lastElementChild.textContent = C.R.called || "Your town"; }
/* over every site he can see: how far it has come, or what it waits for. A touch opens its card */
const signs = []; function siteTags() {
  const box = $("#signs"), R = C.R, z = S.cam.z, L = []; if (stroll) return; if (z > 9 && z < 170 && !film && mode !== "build") for (const id in R.works) { const w = R.works[id], b = !w.tiles && R.about(id, w); if (!b || L.length > 11) continue; const f = b.foot || [0, 0, 1, 1], x = b.x - f[0] + f[2] / 2, y = b.y - f[1] + f[3] / 2, p = S.project(x, f[2] > 1 ? 1.5 : .95, y); if (p[0] < -20 || p[1] < 60 || p[0] > S.w + 20 || p[1] > S.h - 60 || covered(p[0] - 44, p[1] - 34, p[0] + 44, p[1])) continue; L.push([w, b, p]); }
  L.forEach(([w, b, p], i) => { let t = signs[i]; if (!t) { t = signs[i] = el("button", { type: "button", tabindex: -1, onclick: () => choose({ x: t.at.x, y: t.at.y }) }, el("s", {}), el("b", {})); box.append(t); } t.at = b; t.hidden = false; const k = Math.floor(Math.min(1, w.t / Math.max(1, w.T)) * 100), now = performance.now(), say = t.of === w && now < t.due ? t.lastChild.textContent : ((t.due = now + 400), (t.of = w), stateOf(C.R, b.id, w, true).badge); if (t.lastChild.textContent !== say) { t.lastChild.textContent = say; t.style.setProperty("--k", k / 100); t.setAttribute("aria-label", `${TYPES[b.type].label}: ${say}`); } t.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-100%)`; }); for (let i = L.length; i < signs.length; i++) signs[i].hidden = true;
}
const tag = new Map(); function labels() { const box = $("#labels"), on = S.cam.z < 2.6; if (!on) { if (box.childElementCount) { box.replaceChildren(); tag.clear(); } return; } for (const p of L.plots) { let t = tag.get(p.owner); const n = (W.towns[p.owner] || []).length; if (!t) { t = el("button", { type: "button", style: `--c:${p.color}99`, tabindex: -1, onclick: () => goTo(p.heart[0], p.heart[1], 22) }, p.name, el("small", {})); tag.set(p.owner, t); box.append(t); } const s = n ? plural(n, "piece") : p === me ? "Yours. Empty land." : "Empty land"; if (t.lastChild.textContent !== s) t.lastChild.textContent = s; const [x, y] = S.project(p.center[0], 0, p.center[1]); t.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; t.style.opacity = clamp((2.6 - S.cam.z) * 2, 0, 1); /* no name behind the warning */ t.style.visibility = news && news.low && x - 60 < news.wide && y - 24 < news.low && y + 24 > 114 ? "hidden" : ""; } }

/* ---------- pictures of the pieces: the real models, photographed ---------- */
function thumb(n, lv = 2) { const r = n === "stairs" ? 2 : isBuilding(n) ? rot : 0; return faces.ask(el("canvas", { width: 152, height: 136, "aria-hidden": "true" }), ["pic", n, lv, r].join(":"), () => S.photo(n, lv, r)); }
function thumbsFor() { if (mode === "build") tray(); }
/* what is shown on the land before it is built; the rest is laid with a finger */
const shownFirst = (n) => !!FOOT[n] || isBuilding(n) && !TYPES[n].paint;
/* the menu itself is in menu.js. Here is only what the piece in his hand can be drawn with */
let menu = null; function tray() {
  loadDetailManifest(); menu = menu || new Menu({ $, el, icon, thumb, faces, realm: () => C.R, rot: () => rot, pick: pickPiece, put: putHere, inspect: inspectCatalog, live: stillLacks, next: () => { const g = C.R.free ? null : C.R.goal(), d = aimOf(g); return !d ? "" : d[0] !== "@" ? d : C.R.has[d.slice(1)] ? "" : d.slice(1); } });
  const T = TYPES[piece], first = shownFirst(piece); $("#brush").hidden = !T.surface; $("#shape").hidden = !T.paint; $("#tall").hidden = piece !== "wall"; $("#rot").hidden = first || !!T.flora || !!T.paint && piece !== "stairs"; $("#tools").hidden = ["brush", "shape", "tall", "rot"].every((k) => $("#" + k).hidden); toolsNow(); hintLine(); menu.show(piece); requestAnimationFrame(() => { body.style.setProperty("--tray", $("#tray").offsetHeight + 68 + "px"); });
}
/* the button, or Enter: a building is shown under the mouse if there is one and it fits there, or else on open ground near by. What is laid by the tile goes under the mouse, or in the middle of the picture */
function putHere() { const m = S.ghostOn && aimed; if (!shownFirst(piece)) { placeAt(...(m || [Math.floor(S.cam.x), Math.floor(S.cam.y)])); return; } const at = m && !fits(...m) ? m : openGround(); if (at) planAt(...at); else toast(needsWater(piece) ? "No water edge is open on your land. Build a pond or moat on your land, then place the watermill beside it." : "There is no open ground for it near here. Go somewhere else on your land and try again.", 4600); }
let aimed = null;
function toolsNow() { for (const b of document.querySelectorAll("#shape button")) b.setAttribute("aria-pressed", String(b.dataset.s === shape)); $("#tall b").textContent = plural(tall, "level"); $("#lower").disabled = tall <= 1; $("#higher").disabled = tall >= 8; }
/* "Next" does what it says: the right piece in his hand, and for a big one a place for it near where he is looking */
let picked = false;
const NEXT = { urgent_food: "farm", urgent_housing: "house", urgent_fuel: "lumber", urgent_defense: (h) => (h.barracks ? "@barracks" : "barracks"), urgent_economy: "lumber", urgent_clothing: (h) => (!h.pasture ? "pasture" : !h.weaver ? "weaver" : "tailor"), stockpile: (h) => (!h.lumber ? "lumber" : !h.sawmill ? "sawmill" : (h.quarry || 0) < 16 ? "quarry" : ((h.house || 0) + (h.cottage || 0) + (h.townhouse || 0)) < 3 ? "house" : !h.granary ? "granary" : "warehouse"), quarry4: "quarry", warehouse: "warehouse", urgent_stable: "stable", clean: "bathhouse", hunt: (h) => (!h.hunter ? "hunter" : !h.kennels ? "kennels" : "falconry"), rest: "graveyard", fine: (h) => (!h.kiln ? "kiln" : !h.limekiln ? "limekiln" : "masonry"), cure: (h) => (h.apothecary ? "dyehouse" : "apothecary"), panes: "glassworks", smoke: "smokehouse", cheese: "dairy", salt: "saltworks", rings: "goldsmith", books: "scriptorium", rope: (h) => (h.ropewalk ? "bowyer" : "ropewalk"), guests: "serai", pigs: (h) => h.sty ? "coop" : "sty", boots: "tannery", light: "chandler", smith: (h) => h.forge ? "smithy" : "forge", bread: (h) => h.windmill || h.watermill ? "bakery" : "windmill", beer: (h) => h.brewery ? "tavern" : "brewery", dress: "tailor", cloth: (h) => h.weaver ? "tailor" : "weaver", saw: (h) => h.sawmill ? "forester" : "sawmill", wood: "lumber", homes: "house", fields: "farm", granary: "granary", stone: "quarry", barracks: "barracks", four: "@barracks", market: "market", wall: "wall", gate: "gate", range: "range", bows: "@range", iron: (h) => h.mine ? "forge" : "mine", store: (h) => h.warehouse ? "granary" : "warehouse", knights: "@stable", keep: "keep" };
/* where a new building is shown first: near where he is looking, or in his town when he is looking somewhere else; and of the spots about as near, one beside something that stands, so that a town grows together */
function faceNearestMarket(x, y) { const markets = (W.towns.joseph || []).filter((b) => b.type === "market"); if (!markets.length) return; let best = markets[0], bd = Infinity; for (const m of markets) { const d = Math.hypot(m.x - x, m.y - y); if (d < bd) { bd = d; best = m; } } const dx = best.x - x, dy = best.y - y; rot = Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 1 : 3) : (dy >= 0 ? 0 : 2); } function openGround() { const c = S.cam, home = townFocus(), U = me.used, off = U ? Math.max(U[0] - c.x, c.x - U[2] - 1, U[1] - c.y, c.y - U[3] - 1) : Math.hypot(c.x-home[0],c.y-home[1]), inside = off < 18 && plotOf([me], Math.floor(c.x), Math.floor(c.y)) === me, [cx, cy] = inside ? [Math.floor(c.x), Math.floor(c.y)] : home.map(Math.floor); if (isBuilding(piece)) faceNearestMarket(cx, cy); /* turn to face the market BEFORE the footprint is taken and ground is chosen/validated: turning afterwards (as first written) could swing a non-square footprint onto tiles fits() never checked */ const f = footFor(piece, rot) || [0, 0, 1, 1], stands = (X, Y) => stackOf(X, Y).length > 0 || over.has(X + "," + Y); const wd = C?.R?.wallDefense ? C.R.wallDefense() : null; const preferInside = Boolean(wd && wd.enclosed && wd.interiorTiles && wd.interiorTiles.size > 0 && !["wall","gate","palisade","tower","archer","moat","bridge","farm","orchard","pasture","vineyard","lumber","forester","quarry","mine","hunter","dock"].includes(piece)); let best = null, least = 1e9; for (let r = 0; r < 60 && r < least; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const x = cx + i, y = cy + j; if (fits(x, y)) continue; let ok = true; for (let v = -1; v <= f[3] && ok; v++) for (let u = -1; u <= f[2]; u++) { const X = x - f[0] + u, Y = y - f[1] + v, onFoot = u >= 0 && u < f[2] && v >= 0 && v < f[3]; if (S.roadAt(X + .5, Y + .5) < 1.4 || ((!needsWater(piece) || onFoot) && L.heightAt(X + .5, Y + .5) < -.12) || S.camp && !camped([{ type: "wall", x: X, y: Y }], C.R.opening) || (stands(X, Y) && !(needsWater(piece) && !onFoot && (isWater(L.name(X, Y)) || stackOf(X, Y).some((b) => isWater(b.type)))))) { ok = false; break; } } if (!ok) continue; let beside = false; for (let v = -4; v <= f[3] + 3 && !beside; v++) for (let u = -4; u <= f[2] + 3; u++) { if (v > -2 && v <= f[3] && u > -2 && u <= f[2]) continue; if (stands(x - f[0] + u, y - f[1] + v)) { beside = true; break; } } const inWall = !preferInside || wd.interiorTiles.has(`${x},${y}`); const s = r + (beside ? 0 : 7) + (inWall ? 0 : 45); if (s < least) { least = s; best = [x, y]; } } return best; }
const aimOf = (g) => { const d = g && NEXT[g.id]; return typeof d === "function" ? d(C.R.has) : d; };
function goalJob(g) {
  if (g.closeWall || g.mending) return null;
  const d = aimOf(g);
  if (!d) return null;
  const active = W.towns.joseph.filter(b => b.type === d && jobOf(b)?.k === "up");
  return active.length + (g.now || 0) >= (g.n || 1) ? active[0] : null;
}
function showNext(g) {
  if (g?.mending) { toast(g.hint,4500); return true; }
  if (g?.closeWall) {
    setMode("build"); pickPiece("wall");
    if (g.wallTarget) {
      const [x,y] = g.wallTarget;
      goTo(x+.5,y+.5,Math.max(24,Math.min(42,S.cam.z)),.8);
      S.select({x0:x,y0:y,w:1,d:1},2);
    }
    toast(g.hint,5000);
    return true;
  }
  let d = aimOf(g); if (!d) return false;
  const b = goalJob(g);
  if (b) {
    setMode("look"); goTo(b.x+.5,b.y+2.5,Math.max(S.cam.z,30),.8); choose({x:b.x,y:b.y});
    return true;
  }
  if (d[0] === "@") { d = d.slice(1); const b = W.towns.joseph.find((b) => b.type === d); if (b) { setMode("look"); goTo(b.x + .5, b.y + 2.5, Math.max(S.cam.z, 30), .8); choose({ x: b.x, y: b.y }); return true; } } setMode("build"); pickPiece(d); const at = FOOT[d] || isBuilding(d) ? openGround() : null; if (at) { planAt(...at); led = d; }
  else if (isBuilding(d)) toast("No clear site nearby. Find room for the building and its yard.",5000);
  return true; }
function pickPiece(n) { unplan(); form = lastGood = null; brush1 = 0; shapeAnchor = null; if($("#card").dataset.catalog) choose(null); picked = true; piece = n; S.ghost(null); tray(); wake(); }
function hintLine(t, sum, back) { if (!menu) return; const T = TYPES[piece], ghost = shownFirst(piece), cost = costOf(piece, 1); menu.tell(piece, { word: t, ghost, sum: sum && sum.n, undo: back && mine.undoStack.length ? () => { S.ghost(null); undo(); hintLine("Taken back."); } : null, goods: sum ? sum.goods : cost && goodsOf(cost, piece, 1), how: ghost ? groundOf(piece) : shape !== "free" && T.paint ? { line: "Drag or tap two ends", ring: "Drag or tap center and rim", square: "Drag or tap two corners" }[shape] : piece === "wall" ? "Drag to lay a line" : piece === "stairs" ? "Tap a wall, or beside one" : T.paint ? "Tap, or drag to paint" : "Tap your land to place it" }); }
function setMode(m) { if(planting!==null){planting=null;$("#card").hidden=true;} unplan(); shapeAnchor = null; mode = m; C.show(m === "army"); body.dataset.mode = m; for (const b of document.querySelectorAll("#dock [data-m]")) b.setAttribute("aria-pressed", String(b.dataset.m === m)); $("#tray").hidden = m !== "build"; S.build(m === "build" || m === "remove"); if (m === "army") requestAnimationFrame(() => body.style.setProperty("--army", $("#army").offsetHeight + "px")); S.ghost(null); choose(null); if (m === "build") { /* the menu opens where he is needed next, until he has chosen something himself */ const d = !picked && !C.R.free && aimOf(C.R.goal()); if (d && TYPES[d]) piece = d; tray(); } if (m === "remove") toast("Tap a piece of yours to remove it. Drag to clear a line. A wall comes down one level at a time.", 3600); if (m === "army") C.find(); if (m === "build" || m === "remove") { const c = S.cam, inside = plotOf([me], Math.floor(c.x), Math.floor(c.y)) === me; if (!inside || c.z < 12) goHome(); } wake(); }

/* ---------- words ---------- */
/* one after the other, and never behind anything (warn.js) */ const voice = new Voice({ $, el, test: TEST, boxes: covers }); voice.Q.hold = () => !!plan || !!body.dataset.arrival || !!body.dataset.door; function toast(t, ms = 3200, label, fn, keep) { voice.say(t, ms, label, fn, keep); sound.cue("toast"); }
const clock = (t) => new Date(t).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const coarse = matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 600;
/* build stamp in the HUD, so a fresh-save report can name its build without
   digging into the save sheet (Joseph fresh play: no stamp visible) */
let buildStamp = "";
fetch("../../../DEPLOY_STAMP.txt", {cache:"no-store"}).then(r=>r.ok?r.text():"").then(v=>{
  const n=Math.max(0,...(v.match(/fort(\d+)/g)||[]).map(t=>+t.slice(4)));
  if(!n)return;
  buildStamp=" · fort"+n;
  // A fast stamp can beat claimTown and a slow one can arrive abroad.
  // The normal startup panel renders the stored label in the former case.
  if(W?.towns?.joseph && S && C && mine)panel();
},()=>{});
function panel() { const t = C && C.R.called || NAMELESS, B = $("#saved b"), sh = $("#show"); if (B.textContent !== t) B.textContent = t; if (sh) { const sl = C && C.R.called ? `Tour ${C.R.called}` : "Tour this town"; if (sh.getAttribute("aria-label") !== sl) sh.setAttribute("aria-label", sl); } if (!W || !S) return; const c = camped(W.towns.joseph, C?.R?.opening, C?.R?.campBeds); const cat = campOrigin(C?.R?.opening); if (!S.campAt || S.campAt[0] !== cat[0] || S.campAt[1] !== cat[1]) { S.campAt = cat; S.campOut = null; S.dirty = true; } if (S.camp !== c) { S.camp = c; S.dirty = true; } const p = mine.pending(), s = $("#saveline"), n = Math.max(W.towns.joseph.length, mine.blocks().length); $("#undo").disabled = !mine.undoStack.length; const failed = mine.problem || C?.bad || mine.storage.temporary; s.className = failed ? "bad" : p.n ? "good" : ""; s.textContent = failed ? "Not saved. Tap here." : !n && !p.n ? (c ? "Camped — no buildings yet" : "Your land is empty") : cloud.on ? { ok: "Saved on all your devices", busy: "Syncing…", idle: "Syncing…", offline: "Saved here, not synced yet", error: "Sync needs you. Tap here.", ask: "Two different forts. Tap here." }[cloud.state] : `Saved on this ${coarse ? "phone" : "computer"}`; if(C?.R.raidTrial)s.textContent="Raid trial · tab copy"; if(buildStamp && !s.textContent.includes(buildStamp))s.textContent+=buildStamp; if (cloud.on && ["error", "ask"].includes(cloud.state)) s.className = "bad"; /* never rebuild the open save sheet under his finger: panel() runs on every town commit (mine.onChange), and replacing the button node between pointerdown and pointerup ate the click — "Start a new town" looked dead in fort88 play. The sheet refreshes on open and on its own actions. */ }
function sheet(k, title, ...nodes) { const d = $("#sheet"); $("#sheet-t").textContent = title; $("#sheet-b").replaceChildren(...nodes.flat().filter(Boolean)); if(k==="town-news" || d.dataset.k==="town-news")d.scrollTop=0; d.dataset.k = k; if (!d.open) { d.showModal(); d.scrollTop = 0; } }
const where = (cls, b, t) => [el("i", { class: cls }), el("div", {}, el("b", {}, b), el("span", {}, t))];
/* the same fort on another device (carry.js) */
const told = (o) => { const q = CARRY.sum(o); return !q.pieces && !q.men ? "nothing built yet" : [plural(q.pieces, "piece"), q.men && plural(q.men, "soldier"), q.at && `last changed ${clock(q.at)}`].filter(Boolean).join(", "); };
async function carry(how) { try { C.keep(); const code = await CARRY.pack(mine.storage), link = location.origin + location.pathname + "#go=" + code; if (how === "copy") { await navigator.clipboard.writeText(link); toast("Copied. Paste it to yourself, then open it on the other device.", 6000); } else if (how === "file") download(`fort-to-go-${stamp()}.txt`, link); else await navigator.share(link.length < 6000 ? { title: "My fort", url: link } : { title: "My fort", files: [new File([link], `fort-to-go-${stamp()}.txt`, { type: "text/plain" })] }); } catch (e) { if (e && e.name !== "AbortError") toast("That didn't go through. Try Save as a file.", 5000); } }
function arrive(o, back) {
  try { o=migrateCampaign(o,slot); } catch(e) { toast(e.message,6500);return; }
  const act = (t, f, c = "") => el("button", { type: "button", class: "act " + c, onclick: f }, t); sheet("go", back ? "Bring back the earlier fort?" : "Open this fort here?", el("div", { class: "where" }, ...where("", back ? "The earlier one" : "The one you sent", told(o)), ...where("warn", "On this device now", told(CARRY.here(mine.storage)))), el("p", {}, "It takes the place of the one on this device, which is set aside so you can bring it back."), el("div", { class: "acts" }, act(back ? "Bring it back" : "Use the one I sent", async () => { try { C.keep(); if(C.bad||mine.problem)throw Error("save the current town first"); await mine.vaultDone; await bringBack(o, { storage: mine.storage, vault: mine.vault }); C.keep = () => {}; mine.write = () => true; history.replaceState(null, "", location.pathname + location.search); location.reload(); } catch (e) { toast("This browser wouldn't save it: " + e.message, 6000); } }, "go"), act("Keep what's here", () => { history.replaceState(null, "", location.pathname + location.search); $("#sheet").close(); }))); }
async function arrivals() { if (!location.hash.includes(CARRY.MARK)) return; try { const o = await CARRY.unpack(location.hash); if (o) arrive(o); } catch (_) { toast("That link was cut short on the way. Send it as a file instead.", 7000); } }
/* ---------- the same fort on every device, by itself (cloud.js) ---------- */
let syncDue = 0, touched = 0;
function syncNow(last) { clearTimeout(syncDue); syncDue = 0; if (!cloud.on || W.campaign?.passage || mine.storage.active!==HOME) return; C.keep(); if(C.bad||mine.problem)return; return cloud.round({ last, ask: which, swap: again }); }
function again() { C.keep = () => {}; try { sessionStorage.setItem(VIEW+"-view", JSON.stringify([S.cam.x, S.cam.y, S.cam.z])); } catch (_) { /* it opens at home instead */ } location.reload(); }
function syncing() {
  cloud.onChange(() => { panel(); if ($("#sheet").open && $("#sheet").dataset.k === "sync" && cloud.state !== "ask") syncSheet(); }); addEventListener("pointerdown", () => { touched = Date.now(); }, true); addEventListener("keydown", () => { touched = Date.now(); }, true); mine.onChange(() => { if (cloud.on && !syncDue) syncDue = setTimeout(() => syncNow(), 12000); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) syncNow(true); else syncNow(); }); setInterval(() => { if (!document.hidden && !plan && Date.now() - touched > 8000) syncNow(); }, 70000); syncNow();
}
/* both have changed since they were last the same: his choice, and the other is set aside */
function which(up) {
  const act = (t, f, c = "") => el("button", { type: "button", class: "act " + c, onclick: f }, t), from = up.fort.by && up.fort.by !== cloud.device ? `your ${up.fort.by}` : "your other device", go = (f) => async () => { try { await f(); } catch (e) { toast(e.message, 6000); } };
  sheet("go", "Which fort do you want?", el("p", {}, "You built on both devices before they could sync. Pick one. The other is set aside, so you can bring it back."), el("div", { class: "where" }, ...where("", `From ${from}`, told(up.fort)), ...where("", `On this ${cloud.device}`, told(CARRY.here(mine.storage)))), el("div", { class: "acts" }, act(`Use the one from ${from}`, go(async () => { C.keep(); await cloud.pull(up, true); again(); }), "go"), act("Keep this one", go(async () => { mine.storage.setItem(CARRY.BEFORE, JSON.stringify({ v: 1, fort: up.fort.fort, realm: up.fort.realm, at: up.fort.at })); C.keep(); await cloud.push({ over: up.sha }); $("#sheet").close(); toast("Kept. Your other device will catch up."); }), "go")));
}
function syncSheet() {
  if(!mine.storage.syncEnabled)return;
  const act = (t, f, c = "") => el("button", { type: "button", class: "act " + c, onclick: f }, t);
  if (cloud.on) { const m = cloud.memo; sheet("sync", "Sync", el("div", { class: "where" }, ...where({ ok: "", busy: "", idle: "", offline: "warn" }[cloud.state] ?? "bad", { ok: "In sync", busy: "Syncing…", idle: "Syncing…", offline: "Waiting for a connection", ask: "Two different forts" }[cloud.state] || "Something needs fixing", cloud.say || (m.at ? `Last saved ${clock(m.at)}${m.by && m.by !== cloud.device ? ` from your ${m.by}` : ""}.` : "Saving for the first time."))), el("p", {}, "It saves by itself a few seconds after you build, and when you leave. Your other device picks it up when you open the Fort there."), el("div", { class: "acts" }, act("Sync now", () => { if (cloud.state === "ask") cloud.set("idle"); syncNow(); }, "go"), act("Turn off on this device", () => { cloud.forget(); panel(); saveSheet(); }, "no"))); return; }
  const box = el("input", { type: "password", id: "sync-key", placeholder: "Paste the key here", autocomplete: "off", spellcheck: "false", "aria-label": "Your key" }), note = el("p", { class: "note", role: "status" }), join = act("Turn on sync", async () => { join.disabled = true; note.textContent = "Checking the key…"; try { await cloud.connect(box.value); box.value = ""; note.textContent = ""; await syncNow(); if (cloud.state !== "ask") syncSheet(); } catch (e) { note.textContent = e.message; } join.disabled = false; }, "go");
  sheet("sync", "Sync your phone and PC", el("p", {}, "Your fort is kept in a private place on your GitHub. You make one key that opens only that, and paste it once on each device."), el("ol", { class: "steps" }, el("li", {}, el("a", { href: NEWKEY, target: "_blank", rel: "noopener", class: "act go" }, "Make the key on GitHub")), el("li", {}, "Under Repository access, choose ", el("b", {}, "Only select repositories"), " and pick ", el("b", {}, "fort-saves"), "."), el("li", {}, "Tap ", el("b", {}, "Generate token"), " and copy it. GitHub shows it only once, so paste it on your other device too before you close that page."), el("li", {}, box)), note, el("div", { class: "acts" }, join), el("p", { class: "fine" }, "The key stays in this browser. Other pages of your Hub run in the same place and could read it, which is why it opens nothing but your fort. It lasts a year."));
}
function saveSheet() {
  const act = (t, f, c = "") => el("button", { type: "button", class: "act " + c, onclick: f }, t);
  const was = CARRY.before(mine.storage), aside = el("div", { id: "aside" }); shelf(mine.vault).then((K) => { if (!K.length && was) K = [{ o: was, name: nameOf(was) }]; if (K.length) aside.replaceChildren(el("h3", {}, "Towns you set aside"), ...shelfRows({ el, told, back: (o) => arrive(o, true) }, K)); });
  /* which build this is, so that whoever reports something can say so */ const build = el("p", { class: "fine", id: "build" }, "Version: looking it up…"); fetch("../../../DEPLOY_STAMP.txt", { cache: "no-store" }).then((r) => r.text()).then((v) => { const n = Math.max(0, ...(v.match(/fort(\d+)/g) || []).map((t) => +t.slice(4))); build.textContent = n ? `Version: fort${n}` : "Version: unknown"; }, () => { build.textContent = "Version: can't be looked up without a connection."; });
  sheet("save", cloud.on ? "Your fort is saved and synced" : "Your fort is saved on this device", build, el("label", { class: "named" }, el("span", {}, "Your town's name"), el("input", { type: "text", id: "town-name", maxlength: 26, placeholder: NAMELESS, value: C.R.called || "", autocomplete: "off", onchange: (e) => callIt(e.target.value) })), el("div", { class: "where" },
    ...where(mine.problem || C.bad || mine.storage.temporary ? "bad" : "", cloud.on ? "On this device" : "On this device only", mine.problem || (mine.storage.temporary || C.bad ? "Progress may be lost when this window closes. Back up your town now." : "") || (mine.s.at ? `Every piece is saved the moment you place it. Last change ${clock(mine.s.at)}.` : "Every piece is saved the moment you place it. You haven't built yet.")),
    ...where(mine.second === false ? "warn" : "", "Backup map, same device", mine.second === null ? "No verified map copy yet. A full backup also includes your people and supplies." : mine.second === false ? `No verified backup map${mine.secondError ? ` (${mine.secondError})` : ""}. Keep a backup file.` : "Map verified. Download a full backup to include your people and supplies. Clearing site data erases both local copies."),
    ),
    el("h3",{},"Campaigns"),
    el("p",{},slot==="sandbox"?"You are in the separate sandbox.":"Your buildings, people and journeys stay in this campaign."),
    el("div",{class:"acts"}, ...SLOTS.map((id,i)=>{
      const b=act(["Home","Second","Third","Sandbox"][i],()=>{
        C.keep();
        if(C.bad||mine.problem||mine.storage.temporary){toast("Make a backup before changing campaigns.");return;}
        const url=new URL(location.href);url.hash="";url.searchParams.set("campaign",id);
        location.replace(url);
      });
      b.disabled=id===slot;return b;
    })),
    el("div",{class:"acts"},act("Save a milestone",async()=>{
      C.keep();
      if(C.bad||mine.problem||!await shelve(mine.vault,CARRY.here(mine.storage))){
        toast("Milestone could not be verified. Save a backup file.");return;
      }
      saveSheet();toast("Milestone saved on this device.");
    }),slot==="home"&&mine.storage.hasLegacy?act("Review earlier fort",()=>{
      try{arrive(mine.storage.legacy(),true);}catch(e){toast(e.message,6500);}
    }):null),
    mine.storage.syncEnabled ? el("div", { class: "acts" }, act(cloud.on ? "Sync" : "Sync your phone and PC", () => syncSheet())) : null, el("h3", {}, "Backup file"), el("p", {}, "Your whole town in one file. Open it here on any device to bring it back."), el("div", { class: "acts" }, act("Save a backup", backup), act("Open a file", () => { const i = el("input", { type: "file", accept: ".json,.txt,application/json,text/plain" }); i.onchange = () => i.files[0] && readFile(i.files[0]); i.click(); })),
    aside, el("h3", {}, "The film"), el("p", {}, "How it began: the one that plays before a new town."), el("div", { class: "acts" }, act("Watch the film", watchFilm)), el("h3", {}, "A new town"), el("p", {}, "Begin again on empty land. This town is backed up first, and you can bring it back."), el("div", { class: "acts" }, act("Start a new town", newTown, "no")));
}
const stamp = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-"); const canShare = () => { try { return !!navigator.canShare && navigator.canShare({ files: [new File(["{}"], "a.json", { type: "application/json" })] }) || !!navigator.canShare && navigator.canShare({ files: [new File(["x"], "a.txt", { type: "text/plain" })] }); } catch (_) { return false; } };
function download(name, text) { const a = el("a", { href: URL.createObjectURL(new Blob([text], { type: "application/json" })), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
async function send(how) { const c = mine.changeFile(W.index), name = `fort-change-joseph-${stamp()}`, text = JSON.stringify(c, null, 1), n = mine.pending().n; try { if (how === "share") { let f = new File([text], name + ".json", { type: "application/json" }); if (!navigator.canShare({ files: [f] })) f = new File([text], name + ".txt", { type: "text/plain" }); await navigator.share({ files: [f], title: "Fort change", text: `Fort change from Joseph: ${plural(n, "change")}. Fold it into world.json.` }); } else if (how === "copy") await navigator.clipboard.writeText(`Fold this into the fort's shared world (tools/mythos/fort-fold.mjs):\n${await shrink(c)}`); else if (how === "file") download(name + ".json", text); else { const small = await shrink(c), url = "https://github.com/jpavia10/prometheus-hub/issues/new?title=" + encodeURIComponent(`Fort change: joseph, ${plural(n, "change")}`) + "&body=" + encodeURIComponent(`Joseph built on his land. Check and fold in with \`node tools/mythos/fort-fold.mjs\`.\n\n${small}\n`); if (url.length > 7800) { toast("Too many changes to fit in a link. Use the file instead.", 5000); return; } window.open(url, "_blank", "noopener"); } mine.markSent(how); saveSheet(); toast(how === "copy" ? "Copied. Paste it to Claude or Sebastian." : how === "file" ? "Saved to your downloads." : how === "github" ? "Submit the request on GitHub to finish." : "Handed over."); } catch (e) { if (e && e.name === "AbortError") return; toast("That didn't go through: " + (e && e.message || e), 5000); } }
/* the whole town in one file: the pieces as they always were in it, and beside them everything else (people, soldiers, stores, the book), which "Open a file" reads first */
async function wholeFile() { C.keep(); if(C.bad||mine.problem)throw Error("current progress was not saved"); const name = `fort-backup-${nameOf({ realm: { called: C.R.called } }).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "town"}-${stamp()}.json`; download(name, JSON.stringify({ format: "mythos-fort-backup", version: 1, owner: "joseph", town: C.R.called || NAMELESS, made_at: new Date().toISOString(), whole: await CARRY.pack(mine.storage), blocks: W.towns.joseph }, null, 1)); return name; }
async function backup() { try { await wholeFile(); toast("Your whole town is in your downloads: buildings, people and stores."); } catch (e) { toast("The file couldn't be made: " + e.message, 6000); } }
/* the film before a new town (overture.js). It can be watched again from the page about his town and from the Realm button; the town waits for him meanwhile */
const FILMED = "prometheus.mythos.fort.film", filmOf = (m, storage) => new m.Overture({ el, base: BASE, storage, calm: matchMedia("(prefers-reduced-motion: reduce)").matches || !!navigator.connection?.saveData });
async function watchFilm() {
  if (reel) return; let f = null; try { f = filmOf(await import("./overture.js")); } catch (_) { /* said below */ } if (!f) { toast("The film couldn't be opened. Try again with a connection."); return; } f.calm = false; reel = f; $("#sheet").close(); sound.hush(true);
  let how = "lost"; try { if (await f.load().ready(8)) how = await f.run(); } finally { reel = null; last = 0; sound.hush(false); wake(2000); } if (how === "lost") toast("The film didn't come through. Try again with a better connection.");
}
/* a name for his town, a new town, and the towns he set aside (anew.js) */
function callIt(t) { C.R.called = tidyName(t); C.keep(); panel(); }
const cleared = async (name) => { try { sessionStorage.setItem(VIEW+"-anew", JSON.stringify({ name })); } catch (_) { /* it opens without a word */ } C.keep = () => {}; mine.write = () => true; if (cloud.on) { try { await cloud.push(); } catch (_) { /* it syncs on the next open instead */ } } try { mine.storage.removeItem(FILMED); mine.storage.removeItem(VIEW); sessionStorage.removeItem(VIEW+"-view"); } catch (_) { /* season and hour are a convenience */ } history.replaceState(null, "", location.pathname + location.search); location.reload(); };
function newTown() { const keep0 = C.keep.bind(C); /* keep() sets this.hid — unbound it throws on undefined this (fort92 play) */ try { askAnew({ el, act: (t, f, c = "") => el("button", { type: "button", class: "act " + c, onclick: f }, t), sheet, where, told, close: () => $("#sheet").close(), storage: mine.storage, vault: mine.vault, shared: () => [...mine.shared.keys()], save: (confirmed) => { keep0(); if (!confirmed) return; if (C.bad || mine.problem || mine.storage.temporary) throw new Error("save a backup before changing towns"); C.keep = () => {}; return mine.vaultDone; /* no auto-save may resurrect the old realm while the erase waits */ }, file: wholeFile, again: cleared, sync: cloud.on, say: (t) => { C.keep = keep0; toast(t, 7000); } }); } catch (e) { C.keep = keep0; toast("A new town could not start: " + (e && e.message || e), 7000); } }
function opened() { let o = null; try { o = JSON.parse(sessionStorage.getItem(VIEW+"-anew")); sessionStorage.removeItem(VIEW+"-anew"); } catch (_) { /* no matter */ } if (!o) return; if (o.name) { C.R.called = tidyName(o.name); } panel(); if (body.dataset.arrival) return; toast(`${C.R.called ? C.R.called + " begins" : "A new town begins"}. The old one is set aside: tap the name at the top to find it.`, 9000); }
async function readFile(f) { try { const text = await f.text(); const go = await CARRY.unpack(text); if (go) { arrive(go); return; } let o; try { o = JSON.parse(text); } catch (_) { const { grow } = await import("./store.js"); o = await grow(text); } const r = mine.importFile(o); takeMine(true); S.renew(); L.growFields(me); L.paint(me, 0, 0, PLOT, PLOT, false); L.tTiles.needsUpdate = L.tField.needsUpdate = L.tFar.needsUpdate = true; S.dirty = true; miniDirty = true; panel(); saveSheet(); toast(`${plural(r.added, "piece")} brought in${r.removed ? `, ${r.removed} removed` : ""}${r.skipped ? `. ${r.skipped} skipped because something stands there or it isn't your land` : ""}. Undo takes it back.`, 6000); } catch (e) { toast("That file can't be read as a fort: " + e.message, 6000); } }

function raidReportSheet(rep) {
  const target = rep || (C && C.R && (C.R.lastRaid || (C.R.raidHistory && C.R.raidHistory[0])));
  if (!target) { toast("No raid report yet."); return; }
  const data = buildRaidReportData(C.R, target);
  sheet("raid", data.title, ...renderRaidReport(el, faces, data, {
    goTo: (x, y) => goTo(x, y, Math.max(S.cam.z, 40), .9),
    close: () => $("#sheet").close(),
    history: (C.R && C.R.raidHistory) || [target],
    onSelectRaid: (r) => raidReportSheet(r),
    onOpenEventLog: () => eventHistorySheet(),
  }));
}
function eventHistorySheet() {
  const raids = (C && C.R && C.R.raidHistory && C.R.raidHistory.length) ? C.R.raidHistory : (C && C.R && C.R.lastRaid ? [C.R.lastRaid] : []);
  sheet("events", "Event history", townNews({el,C,sheet,clock,
    back:eventHistorySheet,backLabel:"Event history",close:()=>{ $("#sheet").close(); setMode("look"); choose(null); },book:()=>C.book()}),
    ...renderEventHistorySheet(el, {
    events: voice.history(25),
    raids,
    onTriggerEvent: (id) => { $("#sheet").close(); voice.triggerEvent(id); },
    onOpenRaid: (r) => raidReportSheet(r),
    onClose: () => $("#sheet").close(),
  }));
}
function defenseRatingSheet() {
  if (!C || !C.R) return;
  const data = computeDefenseRating(C.R);
  sheet("dev-defense", "Defense rating (Dev)", ...renderDefenseRatingSheet(el, data, {
    onRefresh: () => defenseRatingSheet(),
    onClose: () => $("#sheet").close(),
  }));
}
function carrierViewSheet() {
  if (!C || !C.R) return;
  const data = computeCarrierView(C.R);
  sheet("carriers", "Carriers & delivery queue", ...renderCarrierViewSheet(el, faces, data, {
    onGoTo: (x, y) => { setMode("look"); goTo(x, y, Math.max(S.cam.z, 38), .9); },
    onOpenRoads: () => roadsViewSheet(),
    onRefresh: () => carrierViewSheet(),
    onClose: () => $("#sheet").close(),
  }));
}
function tradeViewSheet(selectedGood = "food", selectedSide = "buy") {
  if (!C || !C.R) return;
  const data = computeTradeView(C.R, { journeys: C.J });
  sheet("trade", "Market & trade", ...renderTradeViewSheet(el, faces, data, {
    selectedGood,
    selectedSide,
    onSelect: (g, side) => tradeViewSheet(g, side),
    onTrade: (g, dir) => {
      const p = C.R.prices(g);
      const why = C.R.trade(g, dir);
      if (why) { toast(why, 4200); return; }
      if (p) recordTradeHistory(C.R, { source: "market", side: dir > 0 ? "buy" : "sell", good: g, qty: p.n, gold: dir > 0 ? p.buy : p.sell });
      C.keep(); C.count();
      tradeViewSheet(g, dir > 0 ? "buy" : "sell");
    },
    onOpenAtlas: () => W.openAtlas(),
    onOpenBazaar: () => C.bazaar && C.bazaar.open(),
    onRefresh: () => tradeViewSheet(selectedGood, selectedSide),
  }));
}
function censusViewSheet() {
  if (!C || !C.R) return;
  const data = computeTownCensus(C.R);
  sheet("census", "Town census", ...renderTownCensusSheet(el, data, {
    onGoTo: (x, y) => { $("#sheet").close(); setMode("look"); goTo(x + .5, y + .5, Math.max(S.cam.z, 38), .9); choose({ x, y }); },
    onOpenHealth: () => healthViewSheet(),
    onOpenMorale: () => moraleViewSheet(),
    onOpenFolk: () => C.folk && C.folk.list(),
    onRefresh: () => censusViewSheet(),
  }));
}
function armyViewSheet() {
  if (!C || !C.R) return;
  const data = computeArmyDefenseView(C.R);
  sheet("army-view", "Army & defense", ...renderArmyDefenseSheet(el, data, {
    onGoTo: (x, y) => { $("#sheet").close(); setMode("look"); goTo(x + .5, y + .5, Math.max(S.cam.z, 38), .9); choose({ x, y }); },
    onOpenArmy: () => { $("#sheet").close(); setMode("army"); C.pick(C.R.mine().map((m) => m.id)); },
    onRefresh: () => armyViewSheet(),
  }));
}
function treasuryViewSheet() {
  if (!C || !C.R) return;
  const data = computeTreasuryView(C.R);
  sheet("treasury", "Treasury", ...renderTreasurySheet(el, data, {
    onOpenTrade: () => tradeViewSheet("food", "buy"),
    onRefresh: () => treasuryViewSheet(),
  }));
}
function healthViewSheet() {
  if (!C || !C.R) return;
  const data = computeHealthView(C.R);
  sheet("health-view", "Health & healers", ...renderHealthSheet(el, data, {
    onGoTo: (x, y) => { $("#sheet").close(); setMode("look"); goTo(x + .5, y + .5, Math.max(S.cam.z, 38), .9); choose({ x: Math.floor(x), y: Math.floor(y) }); },
    onOpenCensus: () => censusViewSheet(),
    onRefresh: () => healthViewSheet(),
  }));
}
function moraleViewSheet() {
  if (!C || !C.R) return;
  const data = computeMoraleView(C.R);
  sheet("morale-view", "Faith & morale", ...renderMoraleSheet(el, data, {
    onGoTo: (x, y) => { $("#sheet").close(); setMode("look"); goTo(x + .5, y + .5, Math.max(S.cam.z, 38), .9); choose({ x: Math.floor(x), y: Math.floor(y) }); },
    onOpenCensus: () => censusViewSheet(),
    onRefresh: () => moraleViewSheet(),
  }));
}
function roadsViewSheet() {
  if (!C || !C.R) return;
  const data = computeRoadsView(C.R);
  sheet("roads-view", "Roads & paths", ...renderRoadsSheet(el, data, {
    onGoTo: (x, y) => { $("#sheet").close(); setMode("look"); goTo(x, y, Math.max(S.cam.z, 38), .9); },
    onOpenCarriers: () => carrierViewSheet(),
    onRefresh: () => roadsViewSheet(),
  }));
}
function townSheet() {
  const n=W.towns.joseph.length;
  const rows=[el("button",{type:"button",class:"row",onclick:()=>{
    $("#sheet").close();choose(null);goHome();
  }},el("span",{class:"dot",style:"background:"+me.color}),
    el("span",{},el("b",{},"Hearthvale"),el("small",{},n?"Return to your town":
      W.campaign.founded?"Founders’ camp":"Choose your clearing")),
    el("span",{class:"n"},n?n.toLocaleString("en-US"):""))];
  const roadside=C.J.list().map(row=>el("button",{type:"button",class:"row van",onclick:()=>{
    $("#sheet").close();trailTo(row.owner);
  }},el("span",{},el("b",{},row.name+" · "+row.subtitle),
    el("small",{},row.statusLabel+" · "+row.etaText)),el("em",{},row.position?"Follow":"Atlas")));
  const groups = new Map(); for (const p of L.plots) for (const b of W.towns[p.owner] || []) { if (typeof b.placed_at !== "string" || !Number.isFinite(Date.parse(b.placed_at))) continue; const k = p.owner + "|" + b.placed_at.slice(0, 15) + "|" + b.type, g = groups.get(k) || { p, type: b.type, n: 0, at: b.placed_at }; g.n++; if (b.placed_at > g.at) g.at = b.placed_at; groups.set(k, g); } const log = [...groups.values()].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 40).map((g) => el("div", { class: "row" }, el("span", { class: "dot", style: `background:${g.p.color}` }), el("span", {}, el("b", {}, `${g.p === me ? "You" : g.p.name} added ${g.n === 1 ? "a " + TYPES[g.type].label.toLowerCase() : g.n.toLocaleString("en-US") + " × " + TYPES[g.type].label.toLowerCase()}`), el("small", {}, clock(g.at))))); const D=C.R.lair;
  sheet("towns", "Town news", townNews({el,C,sheet,clock,back:townSheet,
      close:()=>{ $("#sheet").close(); setMode("look"); choose(null); },
      book:()=>C.book(),eventHistory:eventHistorySheet}), rows, bookButton(el), D && D.on ? el("button", { type: "button", class: "row", onclick: () => { $("#sheet").close(); C.toLair(); } }, el("span", { class: "dot", style: `background:${D.mood > 1 ? "#e9e2cf" : D.mood ? "#e0a03a" : "#e8402a"}` }), el("span", {}, el("b", {}, D.mood > 1 ? "Your neighbors' camp" : "Raiders' camp"), el("small", {}, `${D.men().length} of them, ${C.wayTo(D)}`)), el("em", {}, "See it")) : null, el("h3", {}, "Trade routes"), ...(roadside.length?roadside:[el("p",{},"No merchants on the way.")]),
      el("div", { class: "acts" }, act("Travel & trade", () => W.openAtlas?.(), "go")), el("h3", {}, "What was built lately"), log.length ? log : el("p", {}, "Nothing yet.")); }
/* what he may want to set before he goes in (front-door.js). All of it is found again in the game, where it always was */
function doorSettings() {
  const seg = (on, t, f) => el("button", { type: "button", "aria-pressed": String(on), onclick: f }, t), row = (...L) => el("div", { class: "seg" }, ...L), act = (t, f) => el("button", { type: "button", class: "act", onclick: f }, t), again = () => { keepPrefs(); doorSettings(); };
  sheet("set", "Settings", el("h3", {}, "Picture"), row(...[["auto", "Automatic"], ["high", "Sharpest"], ["middle", "Middle"], ["low", "Lightest"]].map(([k, t]) => seg(prefs.quality === k, t, () => { prefs.quality = k; finely(); again(); }))), el("p", {}, "Automatic finds what this device can draw smoothly. If the Fort stutters, try Lightest."),
    el("h3", {}, "Falling snow, leaves and petals"), row(seg(!!prefs.falling, "On", () => { prefs.falling = S.weatherOn = true; again(); }), seg(!prefs.falling, "Off", () => { prefs.falling = S.weatherOn = false; again(); })),
    el("h3", {}, "More"), el("div", { class: "acts" }, act("Music and sound", soundSheet), act("Saves and sync", saveSheet)));
}
let hourly = 0; let townSpeed = 1;
function skySheet() { const H = hours({ el, prefs, now: () => S.hour, real: () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; }, go: (h, quick) => { prefs.hour = h; if (quick) { hourAim = null; S.hour = h; } else hourAim = h; wake(); }, keep: keepPrefs }); clearInterval(hourly); hourly = setInterval(() => { if ($("#sheet").open && $("#sheet").dataset.k === "sky") H.show(); else clearInterval(hourly); }, 250); const now = seasonNow(), turnTo = nextTurn(Date.now());
  const se = (s) => el("button", { type: "button", "aria-pressed": String(!prefs.real && !prefs.turn && s === now), onclick: () => { prefs.real = prefs.turn = false; prefs.season = s; S.setSeason(s); turnSeason(); wake(4000); keepPrefs(); skySheet(); } }, s[0].toUpperCase() + s.slice(1)); const qa = (k, t) => el("button", { type: "button", "aria-pressed": String(prefs.quality === k), onclick: () => { prefs.quality = k; keepPrefs(); finely(); skySheet(); } }, t);
  sheet("sky", "Hour and season", el("h3", {}, "Town speed"),
    el("div",{class:"seg"},...[1,2,3].map(n=>el("button",{type:"button","data-speed":n,
      "aria-pressed":String(townSpeed===n),onclick:()=>{ townSpeed=n; whenSaid=""; whenIs(); skySheet(); wake(500); }},n+"×"))),
    el("p",{},"Speeds up the town, including raids, while you play. Returns to 1× on reload."), el("h3", {}, "Hour"), ...H.nodes, el("h3", {}, "Season"), el("div", { class: "seg" }, el("button", { type: "button", "data-turn": 1, "aria-pressed": String(!!prefs.turn), onclick: () => { prefs.turn = true; prefs.real = false; S.setSeason(seasonAt(Date.now())); prefs.seen = seasonAt(Date.now()); turnSeason(); wake(4000); keepPrefs(); skySheet(); } }, "With the year"), ...SEASONS.map(se), el("button", { type: "button", "aria-pressed": String(!!prefs.real && !prefs.turn), onclick: () => { prefs.real = true; prefs.turn = false; turnSeason(); S.setSeason(realSeason()); wake(4000); keepPrefs(); skySheet(); } }, "Real season")), el("p", {}, prefs.turn ? `A year in your town is a week. It is ${now}, and ${turnTo.s} comes in ${span((turnTo.at - Date.now()) / 6e4)}.` : "The season stays as you set it."), el("div", { class: "seg", style: "margin-top:8px" }, el("button", { type: "button", class: "tog", "aria-pressed": String(prefs.falling), onclick: () => { prefs.falling = !prefs.falling; S.weatherOn = prefs.falling; keepPrefs(); skySheet(); } }, "Falling snow, leaves and petals")), el("h3", {}, "Weather"), el("div", { class: "seg" }, ...[["auto", "As it comes"], ["dry", "Clear"], ["rain", "Rain"], ["storm", "Storm"]].map(([k, t]) => el("button", { type: "button", "data-wx": k, "aria-pressed": String((prefs.wx || "auto") === k), onclick: () => { prefs.wx = S.wx = k; wake(9000); keepPrefs(); skySheet(); } }, t))), el("h3", {}, "Picture"), el("div", { class: "seg" }, qa("auto", "Automatic"), qa("high", "Sharpest"), qa("middle", "Middle"), qa("low", "Lightest")), el("p", {}, `Automatic finds what this device can draw smoothly and remembers it. Now it is at ${level() + 1} of ${LEVELS.length}.`), el("div", { class: "acts" }, el("button", { type: "button", class: "act", onclick: () => { $("#sheet").close(); bench(); } }, "Test the speed on this phone"), ...(isDevMode(location, mine && mine.storage) ? [el("button", { type: "button", class: "act", onclick: () => defenseRatingSheet() }, "Defense rating (Dev)")] : []))); }

/* ---------- how fast it really runs, measured on the phone in his hand ---------- */
let perf = null; function perfLine() { if (tick % 15) return; const f = frames.slice(-60), a = f.reduce((s, x) => s + x[0], 0) / f.length, c = f.reduce((s, x) => s + x[1], 0) / f.length; perf.textContent = `${(1000 / a).toFixed(0)} fps  cpu ${c.toFixed(1)} ms\n${S.stats.calls} draws  ${(S.stats.tris / 1000).toFixed(0)}k triangles\ndetail ${level() + 1} of ${LEVELS.length}, ${S.dpr.toFixed(2)}x  ${S.stats.pieces.toLocaleString("en-US")} pieces near`; }
async function bench() { perf = perf || el("div", { id: "perf" }); body.append(perf); const legs = []; const stops = [["Whole land", 2500, 2500, fitZoom()], ["Woods", 1960, 2040, 7], ["Harbour", 2505, 2714, 10], ["North pass", 2654, 1770, 12], ["Home", ...townFocus(), 26], ["Home close", ...townFocus(), 44]]; for (const [n, x, y, z] of stops) { goTo(x, y, z, 2); wake(6000); await new Promise((r) => setTimeout(r, 2100)); frames = []; const Q = S.slide.stats, seen = [Q.slid, Q.whole], t = performance.now(); while (performance.now() - t < 2200) { panBy(2.2 * Math.sin((performance.now() - t) / 300), 1.6 * Math.cos((performance.now() - t) / 260)); wake(1000); await new Promise((r) => requestAnimationFrame(r)); } const f = frames.map((v) => v[0]).sort((a, b) => a - b); const med = f[f.length >> 1] || 0, p95 = f[Math.floor(f.length * .95)] || 0; /* why: how many of those pictures drew the whole scene, and how long the phone's processor was at it (30 Dec 2026: his numbers said that it was slow, and not what was) */ const all = Q.slid - seen[0] + Q.whole - seen[1], busy = frames.map((v) => v[1]).sort((a, b) => a - b); legs.push([n, med, p95, S.stats.calls, S.stats.tris, all ? Math.round(100 * (Q.whole - seen[1]) / all) : 0, busy[busy.length >> 1] || 0]); }
  /* and down in the street (pace.js) */ try { const { walkLegs } = await import("./pace.js"), wait = (ms) => new Promise((r) => setTimeout(r, ms)); await walkLegs({ R: C.R, walk: walkHim, stroll: () => stroll, rooms: (b) => { try { return !!C.peek.look(b); } catch (_) { return false; } }, wait, leg: async (n, ms, each) => { frames = []; const t = performance.now(), s0 = S.shades; while (performance.now() - t < ms) { each((performance.now() - t) / 1000); wake(1000); await new Promise((r) => requestAnimationFrame(r)); } const f = frames.map((v) => v[0]).sort((a, b) => a - b), busy = frames.map((v) => v[1]).sort((a, b) => a - b); legs.push([n, f[f.length >> 1] || 0, f[Math.floor(f.length * .95)] || 0, S.stats.calls, S.stats.tris, f.length ? Math.round(100 * (S.shades - s0) / f.length) : 0, busy[busy.length >> 1] || 0]); } }); } catch (e) { console.warn("the walk could not be timed", e); }
  perf.remove(); perf = null; const build = await fetch("../../../DEPLOY_STAMP.txt").then((r) => r.text()).then((v) => (v.match(/\(fort\d+\)/g) || []).pop() || "", () => ""); const text = `Fort speed test ${clock(Date.now())} ${build}\n${navigator.userAgent}\n${innerWidth}x${innerHeight} at ${S.dpr.toFixed(2)}x, detail ${level() + 1} of ${LEVELS.length}\n` + legs.map((l) => `${l[0]}: ${(1000 / l[1]).toFixed(0)} fps (slowest 5%: ${l[2].toFixed(0)} ms), ${l[3]} draws, ${(l[4] / 1000).toFixed(0)}k triangles, ${l[0].startsWith("Walking") ? "shadows drawn again" : "all redrawn"} ${l[5]}%, processor ${l[6].toFixed(0)} ms`).join("\n"); window.__bench = legs; sheet("bench", "Speed on this phone", ...legs.map((l) => el("div", { class: "row" }, el("span", {}, el("b", {}, l[0]), el("small", {}, `slowest 5%: ${l[2].toFixed(0)} ms · ${(l[4] / 1000).toFixed(0)}k triangles`)), el("span", { class: "n" }, `${(1000 / l[1]).toFixed(0)} fps`))), el("div", { class: "acts" }, el("button", { type: "button", class: "act go", onclick: () => navigator.clipboard.writeText(text).then(() => toast("Copied. Paste it to Claude."), () => toast("This browser won't copy it.")) }, "Copy the result"))); }

const draw = (t) => { timberWatch?.frame(0,true); if (t !== undefined) S.time = t; if (TEST && prefs.clock !== "slow") S.hour = hourNow(); S.season = S.seasonTo.slice(); C.R.chill = chillOf(S.season); if (C.R.hearths) S.hearth = C.R.hearths.smoke(); sites.frame(); C.T.draw(C.R, 9); beaconLight(); S.frame(0); siteTags(); if (faces) faces.next(); if (fieldLive) fieldLive(); C.over(0); labels(); miniView(); whenIs(); S.renderer.getContext().finish(); return { ...S.stats }; };
window.__fort = { get liveUI() { return liveUI; }, opening: () => C?.R?.opening?.summary?.() || null, previewClearing: (x, y) => liveUI?.previewClearingAt?.(x, y), openRealmHub: () => liveUI?.openRealmHubSheet(), openTownHall: () => liveUI?.openTownHallSheet(), openEconomy: () => liveUI?.openEconomySheet(), openInfluence: () => liveUI?.openInfluenceSheet(), openSettlers: () => liveUI?.openSettlersSheet(), openWonders: () => liveUI?.openWondersWorldSheet(), openCivic: () => liveUI?.openCivicSheet(), openSandbox: () => liveUI?.openSandboxSheet(), openNewTown: newTown, triggerUnlockSplash: (o) => liveUI?.triggerUnlockSplash(o),  defenseRating: () => (C && C.R ? computeDefenseRating(C.R) : null), openDefenseRating: defenseRatingSheet, armyView: () => (C && C.R ? computeArmyDefenseView(C.R) : null), openArmyView: armyViewSheet, treasuryView: () => (C && C.R ? computeTreasuryView(C.R) : null), openTreasury: treasuryViewSheet, healthView: () => (C && C.R ? computeHealthView(C.R) : null), openHealthView: healthViewSheet, moraleView: () => (C && C.R ? computeMoraleView(C.R) : null), openMoraleView: moraleViewSheet, roadsView: () => (C && C.R ? computeRoadsView(C.R) : null), openRoadsView: roadsViewSheet, eventHistory: eventHistorySheet, raidReport: (r) => raidReportSheet(r || C?.R?.lastRaid), fireChip, walkHim, lord: lordCard, stroll: () => stroll, listen, wood: woodCard, storm: stormCard, toStorm, stormChip, get news() { return news; }, voice, grips: () => grips, showTown, film_: () => film, get C() { return C; }, draw, lay: (up) => step(up, []), get S() { return S; }, get W() { return W; }, get mine() { return mine; }, setMode, film: false, pick: pickPiece, placeAt: (t, x, y) => { piece = t; return placeAt(x, y); }, tool: (o) => { if (o.shape) shape = o.shape; if (o.tall) tall = o.tall; if (mode === "build") toolsNow(); }, removeAt, choose, undo, goTo, bench, tileScreen: (x, y) => S.project(x + .5, L.heightAt(x + .5, y + .5), y + .5), busy: () => !!fly, hold: (h) => { prefs.clock = "hold"; prefs.hour = S.hour = h; hourAim = null; }, IDX, NAMES };
$("#storm").onclick = () => toStorm(); $("#retry").onclick = () => location.reload(); open().then(result => { window.__fortReady = result !== false; }).catch((e) => { console.error(e); $("#bootline").textContent = /WebGL/i.test(e.message) ? "This browser can't draw the land (WebGL 2 is off)." : "The land didn't load: " + e.message; $("#retry").hidden = false; });
