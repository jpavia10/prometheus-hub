/* Garage math (Sebastian, 2026-11-09): pure fuel + service-due calculations. No DOM, no storage.
   window.GARAGE = { fuelStats, dueStatus } */
(function () {
  "use strict";
  /** entries: [{date, odometer, gallons, cost}] any order. MPG uses the span between the first and
      last odometer readings and all gallons logged after the first entry (the first fill starts the tank). */
  function fuelStats(entries) {
    const es = [...entries].sort((a, b) => a.odometer - b.odometer);
    if (es.length < 2) return { fills: es.length, miles: 0, gallons: 0, mpg: null, costPerMile: null, totalCost: es.reduce((s, e) => s + (e.cost || 0), 0) };
    const miles = es[es.length - 1].odometer - es[0].odometer;
    const gallons = es.slice(1).reduce((s, e) => s + (e.gallons || 0), 0);
    const totalCost = es.reduce((s, e) => s + (e.cost || 0), 0);
    /* Cost per mile counts the same fills as the MPG (22 Dec 2026): the fuel bought after the first fill is the fuel burned over the
       span. Counting the first fill too charged the span for a tank it never used, twice the real cost with two fills logged. */
    const spanCost = es.slice(1).reduce((s, e) => s + (e.cost || 0), 0);
    return { fills: es.length, miles, gallons, mpg: miles > 0 && gallons > 0 ? miles / gallons : null, costPerMile: miles > 0 ? spanCost / miles : null, totalCost };
  }
  const addMonths = (ds, m) => {
    const [y, mo, day] = String(ds).split("-").map(Number);
    const t = new Date(Date.UTC(y, mo - 1 + m, 1));
    const maxDay = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
    t.setUTCDate(Math.min(day, maxDay));
    return t.toISOString().slice(0, 10);
  };
  /** item: {name, miles (interval), months (interval)}; last: {date, odometer} of last service;
      now: {date, odometer}. Due when EITHER trigger passes; the sooner trigger governs. */
  /* A one-time service (the MT-07's break-in, Yamaha's "initial" service) is done once it is logged; before 22 Dec 2026 logging it
     made it fall due again 600 miles later, as if it repeated. */
  const isOnce = (item) => !!(item && (item.once || /\bbreak-in\b|\(initial\)/i.test(String(item.name || ""))));
  function dueStatus(item, last, now) {
    if (!last) return { state: "unknown", dueDate: null, dueMiles: null };
    if (isOnce(item)) return { state: "done", dueDate: null, dueMiles: null, milesLeft: null, daysLeft: null };
    /* GAR-GEM-05 acceptance vocabulary (2026-11-17): Gemini's spec calls this with
       {everyMiles, everyMonths} intervals and {miles} odometer readings. Normalize
       those aliases to the shipped field names; shipped callers are unaffected. */
    if (item.everyMiles != null && item.miles == null) item = { ...item, miles: item.everyMiles };
    if (item.everyMonths != null && item.months == null) item = { ...item, months: item.everyMonths };
    if (last.odometer == null && last.miles != null) last = { ...last, odometer: last.miles };
    if (now.odometer == null && now.miles != null) now = { ...now, odometer: now.miles };
    const dueDate = item.months ? addMonths(last.date, item.months) : null;
    const dueMiles = item.miles ? last.odometer + item.miles : null;
    const milesLeft = dueMiles != null ? dueMiles - now.odometer : null;
    const daysLeft = dueDate ? Math.round((new Date(dueDate + "T12:00:00") - new Date(now.date + "T12:00:00")) / 864e5) : null;
    let state = "ok";
    if ((milesLeft != null && milesLeft <= 0) || (daysLeft != null && daysLeft <= 0)) state = "overdue";
    else if ((milesLeft != null && milesLeft <= 500) || (daysLeft != null && daysLeft <= 30)) state = "due soon";
    return { state, dueDate, dueMiles, milesLeft, daysLeft };
  }
  const GARAGE = { fuelStats, dueStatus, addMonths, isOnce };
  if (typeof window !== "undefined") window.GARAGE = GARAGE;
  if (typeof globalThis !== "undefined") globalThis.GARAGE = GARAGE;
})();
