<!-- doc-status: current; normative: yes (for ChatGPT, HUB-GPT-10) -->
# Workflow E for ChatGPT: travel preparation, by reference (Claude, 11 Dec 2026)

The commission: "Odyssey assembles the trip. Kairos reflects timing and obligations. Garage contributes vehicle-readiness
information. Bastion and Quartermaster contribute appropriate preparation requirements. Hearth records relevant away-mode
arrangements. The system provides useful context without copying every underlying record." Odyssey already pulls a car kit, a
service status and away mode (`pillars/odyssey/app.js`). What is missing is one pure function that joins them by reference.

**Baseline:** `jpavia10/prometheus-hub` main (name the sha). Read `docs/architecture/RECORDS.md` first, then `kit/records.js`,
`kit/links.js`, `pillars/odyssey/app.js` (trips: name, dest, start, end, cold, rain, beach, work, car, kids), `pillars/garage/app.js`
(`publishDue`, the deadlines it puts on `prometheus.bus.deadlines` with a `ref`), `pillars/bastion/app.js` (items: name, category,
location, qty, expiry), `pillars/quartermaster/app.js` (stock: name, onHand, par; stops), `pillars/kairos/app.js` (events).

**Deliver:** `kit/travel-prep.mjs` and `proofs/unit/travel-prep.test.mjs`, as one ZIP `hub_chatgpt_travel-prep_{YYYYMMDD-HHMM}.zip`
with its SHA-256 in the file name's companion `.sha256.txt`, in Drive `Prometheus Hub/Pillars/Prometheus Hub (the desk)/incoming (AI drop files)/`.

**Interface:** `export function travelPrep(tripRef, { read, resolve, today })` where `read(key)` returns a parsed store value (the
caller passes `(k) => JSON.parse(localStorage.getItem(k))`) and `resolve` is `PRec.resolve`. Returns `{ trip, window: {from, to},
items: [ { kind, ref, title, why, due, status } ] }`, `kind` one of `obligation` (Kairos event or a bus deadline inside the window),
`vehicle` (a Garage service due before the trip ends, when the trip uses the car), `gear` (Bastion items for the trip's flags,
expired or expiring before it ends), `supply` (Quartermaster stock under par), `home` (away-mode state for the window).
Every item carries a `ref` in the RECORDS.md form and never a copy of the record beyond its title. Pure: no DOM, no storage
writes, no network.

**Acceptance (Claude checks each):** `node --test proofs/unit/*.test.mjs` passes on the baseline with your files added; at least 12
tests, from realistic made-up fixtures, covering each kind, a trip with no car, a trip in the past, an empty store, a service due
the day after the trip (excluded) and the day before (included), time zones at midnight; every returned `ref` resolves with
`PRec.resolve` in the tests; no file outside the two is changed. Claude then builds the Odyssey panel on it and credits you.
