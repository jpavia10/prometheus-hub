/* Quartermaster & Homestead v2 pure logistics/engineering math:
   corridor round-trip cost, shipping break-even, par-level deficit, Agora packaging coverage,
   Sorento lumber cabin-fit & payload check, mountain cold-temp tire PSI drop, household+pet water/Wh autonomy,
   Tejon/PMC black-ice risk, and store-aisle run sheet formatter. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.QM_CALC = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const CORRIDORS = [
    { id: "bakersfield", name: "Bakersfield Valley Run (I-5 North / Grapevine)", roundTripMiles: 84, elevDropFt: 3720, hubs: "Home Depot, Costco, Lumber, Bulk Grocery" },
    { id: "valencia", name: "Valencia / Santa Clarita Run (I-5 South)", roundTripMiles: 74, elevDropFt: 2880, hubs: "Hardware, Target, Specialty Auto, Medical" },
    { id: "local", name: "Local Mountain Post & Market", roundTripMiles: 9, elevDropFt: 220, hubs: "Post Office, Hardware Basics, Emergency Top-Up" },
    { id: "la", name: "Greater LA / Metro Basin Run", roundTripMiles: 138, elevDropFt: 3900, hubs: "Specialty Suppliers, Dealers, Airport" },
    { id: "ship", name: "Ship to Mountain Door / PO Box", roundTripMiles: 0, elevDropFt: 0, hubs: "Parcel / Freight Delivery" },
  ];

  function loggedMpgFromFills(fills) {
    if (!Array.isArray(fills) || fills.length < 2) return null;
    const sorted = fills
      .filter((f) => f && Number(f.odometer) > 0 && Number(f.gallons) > 0)
      .slice()
      .sort((a, b) => Number(a.odometer) - Number(b.odometer));
    if (sorted.length < 2) return null;
    const miles = Number(sorted[sorted.length - 1].odometer) - Number(sorted[0].odometer);
    const gals = sorted.slice(1).reduce((s, f) => s + Number(f.gallons || 0), 0);
    if (miles <= 0 || gals <= 0) return null;
    return miles / gals;
  }

  function numOr(v, fallback) {
    if (v === "" || v === null || v === undefined) return fallback;
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }

  function evaluateRun({ corridorId = "bakersfield", mpg = 36, gasPrice = 4.85, wearPerMile = 0.14, shippingFee = 12.99, stopCount = 1, piggybackTrip = false } = {}) {
    const cor = CORRIDORS.find((c) => c.id === corridorId) || CORRIDORS[0];
    const cleanMpg = Math.max(8, numOr(mpg, 36));
    const cleanGas = Math.max(1, numOr(gasPrice, 4.85));
    const cleanWear = Math.max(0, numOr(wearPerMile, 0.14));
    const cleanShip = Math.max(0, numOr(shippingFee, 0));
    const stops = Math.max(1, Math.round(numOr(stopCount, 1)));

    const effectiveMiles = piggybackTrip ? Math.min(cor.roundTripMiles, 6) : cor.roundTripMiles;
    const gallons = effectiveMiles / cleanMpg;
    const fuelCost = gallons * cleanGas;
    const wearCost = effectiveMiles * cleanWear;
    const tripCost = fuelCost + wearCost;

    const unbundledCost = stops * (cor.roundTripMiles / cleanMpg * cleanGas + cor.roundTripMiles * cleanWear);
    const bundleSavings = Math.max(0, unbundledCost - tripCost);
    const perStopDriveCost = tripCost / stops;

    const recommendation = cor.roundTripMiles === 0 || cleanShip < tripCost ? "ship" : "drive";

    return {
      corridor: cor,
      miles: effectiveMiles,
      mpg: Number(cleanMpg.toFixed(1)),
      gallons: Number(gallons.toFixed(2)),
      fuelCost: Number(fuelCost.toFixed(2)),
      wearCost: Number(wearCost.toFixed(2)),
      tripCost: Number(tripCost.toFixed(2)),
      shippingFee: Number(cleanShip.toFixed(2)),
      stopCount: stops,
      perStopDriveCost: Number(perStopDriveCost.toFixed(2)),
      bundleSavings: Number(bundleSavings.toFixed(2)),
      netVsShip: Number((cleanShip - tripCost).toFixed(2)),
      breakEvenStops: tripCost <= 0 || cleanShip <= 0 ? 1 : Math.max(1, Math.ceil(tripCost / cleanShip)),
      recommendation,
    };
  }

  const observedCount = v => typeof v === "number" && Number.isFinite(v) && v >= 0;
  function parDeficits(stockList) {
    return (Array.isArray(stockList) ? stockList : [])
      .filter(s => s && !s.archived && observedCount(s.par) && observedCount(s.onHand) && s.par > s.onHand)
      .map(s => ({...s,deficit:s.par-s.onHand}));
  }

  function agoraPackagingCheck(sellingItems, stockList) {
    const activeListings = (Array.isArray(sellingItems) ? sellingItems : []).filter(
      it => it && !it.soldAt && it.status !== "sold" && it.state !== "sold"
    ).length;
    // Shipping category includes tape and other items; only candidate parcel
    // containers count here. This is an estimate, not a reviewed stock mapping.
    const packaging=(Array.isArray(stockList)?stockList:[]).filter(s=>s&&!s.archived&&/mailer|\bbox(?:es)?\b/i.test(String(s.name||"")));
    const known=packaging.filter(s=>observedCount(s.onHand));
    const mailers=known.reduce((sum,s)=>sum+s.onHand,0);
    const complete=packaging.length>0&&known.length===packaging.length;
    return {activeListings,shippingUnitsOnHand:mailers,shortfall:complete?Math.max(0,activeListings-mailers):null,coverageKnown:complete,unknownPackagingCount:packaging.length-known.length};
  }

  /** 2025 Kia Sorento Hybrid lumber cabin-fit & payload check (max payload ~1,140 lb including occupants). */
  function lumberFitCheck({ lengthFt = 12, qty = 10, lbsEach = 26, occupantLbs = 200, payloadCapLbs = 1140 } = {}) {
    const len = Math.max(1, numOr(lengthFt, 8));
    const count = Math.max(1, Math.round(numOr(qty, 1)));
    const unitLb = Math.max(0, numOr(lbsEach, 0));
    const occ = Math.max(0, numOr(occupantLbs, 0));
    const cap = Math.max(200, numOr(payloadCapLbs, 1140));
    const cargoLbs = Math.round(count * unitLb);
    const totalLbs = cargoLbs + occ;
    const tripsNeeded = Math.max(1, Math.ceil(cargoLbs / Math.max(200, cap - occ)));

    let fitMode = "cabin-flat";
    let note = "Fits flat inside Sorento with 2nd & 3rd rows folded, tailgate latched.";
    let redFlagRequired = false;
    if (len > 8 && len <= 10.2) {
      fitMode = "console-passthrough";
      note = "10 ft stock fits diagonal/center-console pass-through (pad dash/armrest) with tailgate latched.";
    } else if (len > 10.2 && len <= 12.5) {
      fitMode = "roof-rack-or-delivery";
      note = "12 ft boards exceed closed cabin (~10.2 ft max). Use rated roof crossbars (check dynamic roof load ~165–220 lb) or lumber yard delivery.";
    } else if (len > 12.5) {
      fitMode = "delivery-or-trailer";
      redFlagRequired = true;
      note = "14–16 ft stock requires lumber delivery or trailer; CVC §24604 mandates a 12x12 red flag / red lamp if load extends >= 4 ft past rear.";
    }
    return { lengthFt: len, qty: count, cargoLbs, totalLbs, payloadCapLbs: cap, overPayload: totalLbs > cap, tripsNeeded, fitMode, redFlagRequired, note };
  }

  /** Mountain cold-weather tire pressure drop (~1 PSI per 10°F ambient drop). */
  function coldTirePsiAdjust({ specPsi = 35, valleyTempF = 68, mountainTempF = 24 } = {}) {
    const base = Math.max(15, numOr(specPsi, 35));
    const tWarm = numOr(valleyTempF, 68);
    const tCold = numOr(mountainTempF, 24);
    const dropF = tWarm - tCold;
    const psiDelta = -(dropF * 0.1);
    const expectedColdPsi = +(base + psiDelta).toFixed(1);
    const setAtWarmPsi = +(base + Math.max(0, dropF * 0.1)).toFixed(1);
    const tpmsLikely = expectedColdPsi <= base * 0.82;
    return { specPsi: base, dropF, expectedColdPsi, setAtWarmPsi, tpmsLikely };
  }

  /** Household + Pet (Wolfgang + 4 cats) potable water & LiFePO4 battery autonomy. */
  function waterAndPowerAutonomy({ gallons = 30, people = 3, dogs = 1, cats = 4, bankWh = 2048, dailyLoadWh = 1400, usableDod = 0.85 } = {}) {
    const dailyGal = Math.max(0.5, Math.max(0, numOr(people, 3)) * 1.0 + Math.max(0, numOr(dogs, 1)) * 0.5 + Math.max(0, numOr(cats, 4)) * 0.15);
    const waterDays = +(Math.max(0, numOr(gallons, 30)) / dailyGal).toFixed(1);
    const usableWh = Math.round(Math.max(0, numOr(bankWh, 2048)) * Math.max(0.5, Math.min(1, numOr(usableDod, 0.85))));
    const dailyWh = Math.max(1, numOr(dailyLoadWh, 1400));
    const loadW = dailyWh / 24;
    const powerHours = +(usableWh / loadW).toFixed(1);
    const powerDays = +(usableWh / dailyWh).toFixed(2);
    return { dailyGal: +dailyGal.toFixed(2), waterDays, usableWh, powerHours, powerDays };
  }

  /** Mountain pass black-ice & radiative frost risk estimator (I-5 Tejon / Mil Potrero). */
  function blackIceRisk({ tempF = 34, dewPointF = 31, windMph = 12, precipRecent = false, elevationFt = 4632 } = {}) {
    const t = numOr(tempF, 34);
    const dp = numOr(dewPointF, 31);
    const spread = Math.max(0, t - dp);
    const wet = !!precipRecent || spread <= 3.5;
    let level = "low";
    let reason = "Dry air / above freezing pavement margin.";
    if (t <= 33 && wet) {
      level = "high";
      reason = "Sub-33°F with moisture/dew-point convergence — shaded curves, bridges & pass grades high black-ice risk.";
    } else if (t <= 37 && (wet || Number(elevationFt) >= 4500)) {
      level = "watch";
      reason = "Radiative cooling can drop bridge decks & shaded 4,500+ ft asphalt below 32°F even when air reads 34–37°F.";
    }
    return { level, spreadF: +spread.toFixed(1), wet, windMph: Number(windMph) || 0, reason };
  }

  function aisleForItem(text) {
    const s = String(text || "").toLowerCase();
    if (/2x\d|4x\d|6x\d|lumber|board|post|joist|stringer|fascia|trim|plywood|concrete|rebar/.test(s)) return "1 · Lumber & Building Materials";
    if (/simpson|hanger|screw|bolt|nail|washer|anchor|flashing|tape|bracket/.test(s)) return "2 · Hardware, Fasteners & Tie-Downs";
    if (/paint|primer|stain|caulk|filler|sealant|brush/.test(s)) return "3 · Paint, Caulking & Sealants";
    if (/wire|breaker|conduit|led|battery|cell|solar|propane|fuel/.test(s)) return "4 · Electrical, Power & Fuel";
    if (/mailer|box|packing|usps|ups|parcel|stamp/.test(s)) return "5 · Shipping & Parcel Drop";
    if (/water|food|grocery|costco|pantry|litter|pet/.test(s)) return "6 · Bulk Pantry, Water & Pet";
    return "7 · General Errands";
  }

  function formatAisleRunSheet(stops, corridorName = "All Corridors") {
    const open = (Array.isArray(stops) ? stops : []).filter((x) => x && !x.done);
    const groups = new Map();
    for (const st of open) {
      const aisle = aisleForItem(`${st.item || ""} ${st.store || ""}`);
      if (!groups.has(aisle)) groups.set(aisle, []);
      groups.get(aisle).push(st);
    }
    const sortedKeys = [...groups.keys()].sort();
    const lines = [`QUARTERMASTER VALLEY RUN — ${corridorName} (${open.length} stops)`];
    for (const k of sortedKeys) {
      lines.push(`\n[${k}]`);
      for (const st of groups.get(k)) {
        lines.push(`  [ ] ${st.item}${Number(st.qty) > 1 ? ` x${st.qty}` : ""}${st.store ? ` (${st.store})` : ""}`);
      }
    }
    return { groups: sortedKeys.map((k) => ({ aisle: k, items: groups.get(k) })), text: lines.join("\n") };
  }

  return {
    CORRIDORS,
    loggedMpgFromFills,
    evaluateRun,
    parDeficits,
    agoraPackagingCheck,
    lumberFitCheck,
    coldTirePsiAdjust,
    waterAndPowerAutonomy,
    blackIceRisk,
    aisleForItem,
    formatAisleRunSheet,
  };
});
