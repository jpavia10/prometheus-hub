/* Quartermaster pure logistics math: corridor round-trip cost, shipping break-even, par-level deficit & Agora packaging coverage. */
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

  /** Computes true round-trip vehicle cost vs delivery fee and solo-trip savings from bundling N stops. */
  function evaluateRun({ corridorId = "bakersfield", mpg = 36, gasPrice = 4.85, wearPerMile = 0.14, shippingFee = 12.99, stopCount = 1, piggybackTrip = false } = {}) {
    const cor = CORRIDORS.find((c) => c.id === corridorId) || CORRIDORS[0];
    const cleanMpg = Math.max(8, Number(mpg) || 36);
    const cleanGas = Math.max(1, Number(gasPrice) || 4.85);
    const cleanWear = Math.max(0, Number(wearPerMile) || 0.14);
    const cleanShip = Math.max(0, Number(shippingFee) || 0);
    const stops = Math.max(1, Math.round(Number(stopCount) || 1));

    const effectiveMiles = piggybackTrip ? Math.min(cor.roundTripMiles, 6) : cor.roundTripMiles;
    const gallons = effectiveMiles / cleanMpg;
    const fuelCost = gallons * cleanGas;
    const wearCost = effectiveMiles * cleanWear;
    const tripCost = fuelCost + wearCost;

    const unbundledCost = stops * (cor.roundTripMiles / cleanMpg * cleanGas + cor.roundTripMiles * cleanWear);
    const bundleSavings = Math.max(0, unbundledCost - tripCost);
    const perStopDriveCost = tripCost / stops;

    const recommendation = cor.roundTripMiles === 0 || cleanShip < tripCost
      ? "ship"
      : "drive";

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

  function parDeficits(stockList) {
    return (Array.isArray(stockList) ? stockList : [])
      .filter((s) => s && Number(s.par) > Number(s.onHand || 0))
      .map((s) => ({
        ...s,
        deficit: Number(s.par) - Number(s.onHand || 0),
      }));
  }

  function agoraPackagingCheck(sellingItems, stockList) {
    const activeListings = (Array.isArray(sellingItems) ? sellingItems : []).filter(
      (it) => it && !it.soldAt && it.status !== "sold" && it.state !== "sold"
    ).length;
    const mailers = (Array.isArray(stockList) ? stockList : [])
      .filter((s) => s && /mailer|box|shipping/i.test(String(s.category || "") + " " + String(s.name || "")))
      .reduce((sum, s) => sum + Math.max(0, Number(s.onHand || 0)), 0);
    return {
      activeListings,
      shippingUnitsOnHand: mailers,
      shortfall: Math.max(0, activeListings - mailers),
    };
  }

  return { CORRIDORS, loggedMpgFromFills, evaluateRun, parDeficits, agoraPackagingCheck };
});
