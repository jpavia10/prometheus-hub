/* Quartermaster · Supply & Valley Run Optimizer.
   Pulls live material, emergency, shipping, fuel, and trip signals across Hearth, Bastion, Agora, Garage, and Odyssey. */
(function () {
  "use strict";
  const { $, h, money, num, day, toast, store, download, pickFile, tabs, field, G } = PK;
  const S = store("quartermaster");
  const app = $("#app");
  const C = window.QM_CALC;
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  field({
    count: 720,
    at: [0.74, 0.3],
    scale: 0.22,
    glyph: (n) => [
      ...G.poly(Math.round(n * 0.55), [[-0.9, -0.45], [-0.35, -0.45], [0.25, 0.4], [0.9, 0.4]]),
      ...G.ring(Math.round(n * 0.45), 0.28, 0.35, -0.15),
    ],
  });

  /* plain names that fit a phone (22 Dec 2026, second room): the long corridor names were cut off in every select */
  const CORNAME = { bakersfield: "Bakersfield (I-5 north)", valencia: "Valencia (I-5 south)", local: "Local: post office & market", la: "Greater LA", ship: "Shipped to the door" };
  const DEFAULT_STOPS = [
    { id: "qm-p1", item: "Simpson Strong-Tie ZMAX joist hangers & structural screws", corridor: "bakersfield", store: "Home Depot Bakersfield", qty: 1, estSave: 18, source: "hearth", done: false },
    { id: "qm-p2", item: "Bulk pantry & potable water rotation restock", corridor: "bakersfield", store: "Costco Bakersfield", qty: 1, estSave: 24, source: "bastion", done: false },
  ];

  // Do not seed invented physical inventory on a fresh device. Existing legacy
  // stock rows are retained byte-for-byte until an explicit owner observation.
  let stockWriter=null, stockWriterError="", stockBusy=false, stockEdit=null;
  const STOCK_KEY="prometheus.quartermaster.stock";
  function stockSnapshot(){
    try{
      const raw=localStorage.getItem(STOCK_KEY);
      if(raw===null)return {ok:true,raw:null,rows:[]};
      if(stockWriter){const result=stockWriter.read();return result.ok?result:{...result,rows:[]};}
      const rows=JSON.parse(raw);
      if(!Array.isArray(rows)||rows.some(r=>!r||typeof r.id!=="string"||!r.id)||new Set(rows.map(r=>r.id)).size!==rows.length)throw Error("Invalid stock list");
      return {ok:true,raw,rows};
    }catch(_){return {ok:false,rows:[],error:"Stock ledger could not be read. Original bytes were not changed."};}
  }
  const stockRows=()=>stockSnapshot().rows.filter(r=>!r.archived);
  const knownCount=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0;
  const fieldCount=el=>el.value.trim()===""?null:Number(el.value);
  function observationText(it){
    return knownCount(it.onHand)?String(it.onHand)+(it.unit?" "+it.unit:" · unit unknown"):"Quantity unknown";
  }
  import("./stock-writer.mjs").then(m=>{
    try{stockWriter=m.createStockWriter({storage:localStorage,locks:navigator.locks});if(!navigator.locks)stockWriterError="Exclusive writes unavailable; inventory is read-only.";}
    catch(_){stockWriterError="Storage unavailable; inventory is read-only.";}
    paint();notify();
  }).catch(()=>{stockWriterError="Stock engine unavailable; inventory is read-only.";paint();notify();});
  async function writeStock(intent){
    if(stockBusy)return false;
    if(!stockWriter||stockWriterError){toast(stockWriterError||"Stock engine is loading.");return false;}
    stockBusy=true;
    try{const r=await stockWriter.transaction(intent);if(r.code==="uncertain")stockWriterError="Last write could not be verified. Reload and inspect before another stock change.";toast(r.ok?(r.replayed?"Already recorded.":"Inventory change saved.") : r.error);return r.ok;}
    catch(_){toast("Inventory write failed. Reopen before retrying.");return false;}
    finally{stockBusy=false;paint();notify();}
  }
  /* The run queue is the owner's own (Muse's phone walks, 12 Dec 2026: a device that never used Quartermaster showed two example
     stops as a real queue and "$23 bundle savings"). Examples are no longer queued, and the two left on a device untouched go, once. */
  if (!S.get("stopsSeedGoneV1")) {
    const untouched = (x) => DEFAULT_STOPS.some((d) => d.id === x.id && d.item === x.item && !x.done);
    const kept = S.list("stops").filter((x) => !untouched(x)); if (kept.length !== S.list("stops").length) S.set("stops", kept);
    S.set("stopsSeedGoneV1", 1);
  }

  let activeCorridorFilter = "all";
  const listeners = new Set();
  const notify = () => listeners.forEach((fn) => fn());

  function readExternalList(fullKey) {
    try {
      const v = JSON.parse(localStorage.getItem(fullKey) || "[]");
      return Array.isArray(v) ? v : [];
    } catch (_) {
      return [];
    }
  }

  // Source identity is kept on the existing Quartermaster stop. Legacy typed links
  // remain the return path. If linking fails, a retry repairs that same stop.
  async function queueLinkedStop(req, linkOpts) {
    const key = "prometheus.quartermaster.stops";
    if (!window.QM_INBOX || !window.PRec || !window.PLinks || !navigator.locks) {
      toast("Source-linked queue is unavailable in this browser. No stop added."); return;
    }
    try {
      await navigator.locks.request("prometheus:quartermaster:stops:v1", {mode:"exclusive"}, () => {
        const source = PRec.resolve(req.sourceRef);
        if (!source.found) throw Error("Source no longer exists. Reopen intake.");
        if (req.source === "hearth") {
          const m = readExternalList("prometheus.hearth.materials").find(x => x && String(x.id) === String(source.id));
          const phase = m && readExternalList("prometheus.hearth.phases").find(x => x && String(x.id) === String(m.phase));
          const qty = m && typeof m.qty === "number" && Number.isFinite(m.qty) && m.qty > 0 ? m.qty : null;
          const unit = m && typeof m.unit === "string" && m.unit.trim() ? m.unit : null;
          const label = m ? `Hearth Phase ${m.phase}: ${m.name}${m.qty ? ` (${m.qty} ${m.unit || ""})` : ""}`.trim() : "";
          if (!m || ["purchased","installed","on-site"].includes(m.status) || phase?.status === "completed" || qty !== req.qty || unit !== req.unit || label !== req.item) throw Error("Hearth request changed. Review the current requirement.");
        } else if (req.source === "garage") {
          const due = window.PB && PB.deadlines && PB.deadlines.list().find(x => x && x.source === "garage" && x.kind === "service" && x.ref === req.sourceRef && x.date === req.occurrence && !x.done);
          if (!due || !due.needs || `${due.title}: ${due.needs}` !== req.item) throw Error("Garage requirement changed. Review the current service.");
        }
        const raw = localStorage.getItem(key);
        const rows = raw === null ? [] : JSON.parse(raw);
        if (!Array.isArray(rows)) throw Error("Stop ledger is unreadable.");
        const related = PLinks.about(req.sourceRef, "supplies-for").filter(l => l.peer && l.peer.found && l.peer.pillar === "quartermaster");
        const legacy = rows.filter(st => st && !st.requestKey && related.some(l => l.peer.id === st.id));
        if (legacy.some(st => !st.done)) throw Error("This source already has a legacy open stop. Review that stop first.");
        if (rows.some(st => st && !st.requestKey && !st.done && st.source === req.source && st.item === req.item)) throw Error("A similarly named legacy stop needs explicit review before adding this source.");
        const plan = QM_INBOX.proposal(rows, req, crypto.randomUUID(), new Date().toISOString());
        if (!plan.ok) throw Error(plan.error);
        if (!plan.replayed) {
          if (localStorage.getItem(key) !== raw) throw Error("Stop list changed. Reopen and retry.");
          const out = JSON.stringify(plan.rows);
          localStorage.setItem(key, out);
          if (localStorage.getItem(key) !== out) throw Error("Stop write could not be verified. Reopen and inspect before retrying.");
        }
        if (!plan.row.done && !related.some(l => l.peer.id === plan.row.id)) {
          try {
            PLinks.linkRefs(PRec.ref("quartermaster", "stop", plan.row.id), req.sourceRef, linkOpts);
            const persisted = JSON.parse(localStorage.getItem("prometheus.bus.links") || "[]");
            const target = PRec.parse(req.sourceRef);
            if (!persisted.some(l => l.fromPillar === "quartermaster" && l.fromCollection === "stop" && l.fromId === plan.row.id && l.toPillar === target.pillar && l.toCollection === target.collection && l.toId === target.id && l.kind === "supplies-for")) throw Error("link not verified");
          } catch (_) { toast("Stop saved; return link not verified. Retry this source to repair the link."); return; }
        }
        toast(plan.replayed ? "This source is already recorded." : "Source request queued; stock unchanged.");
      });
    } catch (err) { toast(err.message || "Could not queue source request."); }
    paint(); notify();
  }

  function garageMpg() {
    const fills = readExternalList("prometheus.garage.fuel");
    return C.loggedMpgFromFills(fills) || 36;
  }

  function upcomingTrips() {
    const t = day();
    return readExternalList("prometheus.odyssey.trips")
      .filter((tr) => tr && tr.start && tr.start >= t)
      .sort((a, b) => String(a.start).localeCompare(String(b.start)));
  }

  function crossPillarSignals() {
    const t = day();
    const bastion = readExternalList("prometheus.bastion.items").filter((it) => {
      if (!it) return false;
      if ((Number(it.qty) || 0) <= 0) return true;
      if (!it.expiry) return false;
      const dd = Math.round((new Date(it.expiry + "T12:00:00") - new Date(t + "T12:00:00")) / 864e5);
      return dd <= 45;
    });
    const selling = readExternalList("prometheus.selling.items");
    const pkg = C.agoraPackagingCheck(selling, stockRows());
    const cutlist = Array.isArray(window.HEARTH_CUTLIST) ? window.HEARTH_CUTLIST : [];
    const trips = upcomingTrips();
    return { bastion, pkg, cutlist, trips };
  }

  app.innerHTML = `
    <div class="tabs" role="tablist" aria-label="Quartermaster views">
      <button class="tab" role="tab" id="t-runs" aria-controls="p-runs" aria-selected="true" type="button">Errands</button>
      <button class="tab" role="tab" id="t-calc" aria-controls="p-calc" aria-selected="false" type="button">Drive or ship</button>
      <button class="tab" role="tab" id="t-stock" aria-controls="p-stock" aria-selected="false" type="button">Stock</button>
      <button class="tab" role="tab" id="t-sync" aria-controls="p-sync" aria-selected="false" type="button">Other rooms</button>
    </div>

    <section class="qm-grid" id="p-runs" role="tabpanel" aria-labelledby="t-runs">
      <div class="glass" id="qm-queue">
        <h2>Your errands</h2>
        <div class="qm-kpis" id="qm-kpis"></div>
        <div id="qm-corridors" class="qm-corridors"></div>
        <div class="qm-copy-row" id="qm-copy-row">
          <button class="btn quiet small" type="button" id="qm-copy-aisle">Copy the run sheet</button>
          <span class="stat-s" id="qm-aisle-hint">In store order: lumber, fasteners, paint, power, shipping, bulk</span>
        </div>
      </div>
      <div class="glass">
        <h2>Add a stop</h2>
        <form id="qm-stop-form" class="qm-form-grid">
          <label>What you need<input name="item" required placeholder="e.g. deck screws"></label>
          <label>Where in town<select name="corridor">${C.CORRIDORS.map((c) => `<option value="${c.id}">${esc(CORNAME[c.id] || c.name)}</option>`).join("")}</select></label>
          <details class="qm-more-f"><summary>More: store, how many</summary>
            <div class="qm-form-grid">
              <label>Store<input name="store" placeholder="e.g. Home Depot"></label>
              <label>How many<input name="qty" type="number" min="1" value="1" inputmode="numeric"></label>
            </div>
          </details>
          <div class="qm-submit"><button class="btn" type="submit">Queue the stop</button></div>
        </form>
      </div>
      <div class="glass">
        <h2>Plan a run</h2>
        <p class="sub">The day goes on your shared calendar.</p>
        <form id="qm-plan-form" class="qm-form-grid">
          <label>Where<select name="corridor">${C.CORRIDORS.filter((c) => c.roundTripMiles > 0).map((c) => `<option value="${c.id}">${esc(CORNAME[c.id] || c.name)}</option>`).join("")}</select></label>
          <label>Day<input name="date" type="date" required></label>
          <details class="qm-more-f"><summary>More: a note</summary>
            <label>Note<input name="note" placeholder="e.g. Costco, then Home Depot"></label>
          </details>
          <div class="qm-submit"><button class="btn" type="submit">Put it on the calendar</button></div>
        </form>
        <div id="qm-runs-list" style="margin-top:12px"></div>
      </div>
      <details class="place-more" id="qm-more">
        <summary><b>More tools</b><span>Will the lumber fit in the Sorento · the valley map</span></summary>
        <div id="qm-more-in" class="qm-grid">
          <div class="glass">
            <h2>Will the lumber fit?</h2>
            <p class="sub">Whether 8 to 16 ft boards fit inside the 2025 Sorento Hybrid, on the roof rack, or need yard delivery, and the load against its 1,140 lb payload.</p>
            <div class="qm-form-grid" id="qm-lumber-inputs">
              <label>Board length<select id="ql-len"><option value="8">8 ft</option><option value="10">10 ft</option><option value="12" selected>12 ft (2×6 / 2×8)</option><option value="16">16 ft</option></select></label>
              <label>How many boards<input id="ql-qty" type="number" min="1" max="200" inputmode="numeric" placeholder="Count"></label>
              <label>Pounds per board<input id="ql-lbs" type="number" min="1" max="250" inputmode="decimal" placeholder="From the yard's tag"></label>
              <label>People in the car (lb)<input id="ql-occ" type="number" min="100" max="900" inputmode="numeric" placeholder="Total"></label>
            </div>
            <div id="qm-lumber-out" style="margin-top:10px"></div>
          </div>
        </div>
      </details>
    </section>

    <section class="qm-grid" id="p-calc" role="tabpanel" aria-labelledby="t-calc" hidden>
      <div class="glass">
        <h2>Drive down, or have it shipped?</h2>
        <p class="sub">Your fuel economy from Garage (36 MPG until you log fill-ups there), plus tire and brake wear on the grade, against what delivery costs.</p>
        <div class="qm-form-grid" id="qm-calc-inputs">
          <label>Where<select id="qc-cor">${C.CORRIDORS.filter((c) => c.roundTripMiles > 0).map((c) => `<option value="${c.id}">${esc(CORNAME[c.id] || c.name)} · ${c.roundTripMiles} mi</option>`).join("")}</select></label>
          <label>Miles per gallon<input id="qc-mpg" type="number" step="0.1" min="8" value="36"></label>
          <label>Gas, per gallon<input id="qc-gas" type="number" step="0.05" min="2" value="4.85"></label>
          <label>Wear, per mile<input id="qc-wear" type="number" step="0.01" min="0" value="0.14"></label>
          <label>Delivery fee<input id="qc-ship" type="number" step="0.5" min="0" value="14.99"></label>
          <label>Stops on the run<input id="qc-stops" type="number" step="1" min="1" value="3"></label>
        </div>
        <label class="check" style="margin-top:10px;display:inline-flex;align-items:center;gap:8px">
          <input type="checkbox" id="qc-piggy"> You're already driving down for a trip (about 6 extra miles)
        </label>
        <div id="qm-calc-out"></div>
      </div>
    </section>

    <section class="qm-grid" id="p-stock" role="tabpanel" aria-labelledby="t-stock" hidden>
      <div class="glass">
        <h2>What runs low up here</h2>
        <p class="sub">Set the least you want on the shelf (par) so mailers, water, fuel canisters and fasteners never run out.</p>
        <form id="qm-stock-form" class="qm-form-grid">
          <label>What<input name="name" required placeholder="e.g. Bubble wrap roll"></label>
          <label>Category<select name="category"><option value="homestead">Homestead</option><option value="shipping">Shipping</option><option value="workshop">Workshop</option><option value="emergency">Emergency</option></select></label>
          <label>How many now<input name="onHand" type="number" min="0" max="100000000" step="any" placeholder="Unknown"></label>
          <label>Unit<input name="unit" maxlength="60" placeholder="each, box, gallon…"></label>
          <label>Where it's kept<input name="location" required maxlength="200" placeholder="e.g. Office shelf"></label>
          <label>Par (the least you want)<input name="par" type="number" min="0" max="100000000" step="any" placeholder="Unknown"></label>
          <label>Usually bought<select name="corridor">${C.CORRIDORS.map((c) => `<option value="${c.id}">${esc(CORNAME[c.id] || c.name)}</option>`).join("")}</select></label>
          <div style="display:flex;align-items:end"><button class="btn" type="submit">Save it</button></div>
        </form>
        <p class="stat-s" id="qm-stock-status" role="status"></p>
        <label class="stat-s"><input type="checkbox" id="qm-show-archived"> Show archived items</label>
        <div id="qm-stock-list" style="margin-top:14px"></div>
        <dialog id="qm-stock-edit" aria-labelledby="qm-stock-edit-title" style="max-width:min(520px,calc(100vw - 32px));width:100%;border:1px solid #526359;border-radius:12px;background:#14211f;color:#eef5ef;padding:22px">
          <h2 id="qm-stock-edit-title">Count it again</h2><p class="stat-s" id="qm-stock-edit-current"></p>
          <form id="qm-stock-edit-form" class="qm-form-grid">
            <label>Observed quantity<input name="count" type="number" min="0" max="100000000" step="any" placeholder="Unknown"></label>
            <label>Unit<input name="unit" maxlength="60" placeholder="Unknown"></label>
            <label>Reason<input name="reason" required maxlength="300" placeholder="Counted the shelf, used some…"></label>
            <p class="stat-s">Leave the count blank if you don't know; blank is not zero. Earlier counts are kept.</p>
            <div class="row-actions"><button class="btn" type="submit">Save the count</button><button class="btn quiet" type="button" id="qm-stock-edit-cancel">Cancel</button></div>
          </form>
        </dialog>
      </div>
    </section>

    <section class="qm-grid" id="p-sync" role="tabpanel" aria-labelledby="t-sync" hidden>
      <div class="glass">
        <h2>What the other rooms need</h2>
        <p class="sub">Materials for the house, emergency supplies running out, boxes for what you're selling, services coming due on the car, and your next trip down.</p>
        <div id="qm-sync-out" class="qm-corridors"></div>
      </div>
    </section>
  `;

  $("#qm-plan-form").date.value = day();
  $("#qc-mpg").value = num(garageMpg(), 1);

  function paintCalc() {
    /* the stops on the run are your real count on that route until you change the number yourself */
    const qs = $("#qc-stops");
    if (qs && !qs.dataset.mine) qs.value = Math.max(1, S.list("stops").filter((x) => x && !x.done && x.corridor === $("#qc-cor").value).length);
    const res = C.evaluateRun({
      corridorId: $("#qc-cor").value,
      mpg: +$("#qc-mpg").value || garageMpg(),
      gasPrice: +$("#qc-gas").value || 4.85,
      wearPerMile: +$("#qc-wear").value || 0.14,
      shippingFee: +$("#qc-ship").value || 0,
      stopCount: +$("#qc-stops").value || 1,
      piggybackTrip: $("#qc-piggy").checked,
    });
    const shipWins = res.recommendation === "ship";
    $("#qm-calc-out").innerHTML = `
      <div class="qm-verdict ${shipWins ? "ship" : ""}">
        <div class="stat-k">${esc(CORNAME[res.corridor.id] || res.corridor.name)}</div>
        <b style="font-size:18px">${shipWins ? "Have it shipped: saves " + money(Math.abs(res.netVsShip)) + " over driving down for it" : "Drive it: saves " + money(Math.abs(res.netVsShip)) + " over delivery"}</b>
        <p class="stat-s" style="margin:6px 0 0">
          ${res.miles} miles there and back at ${res.mpg} mpg: <b>${money(res.fuelCost)}</b> of fuel (${res.gallons} gal) and <b>${money(res.wearCost)}</b> of wear on the grade, <b>${money(res.tripCost)}</b> in all,
          or ${money(res.perStopDriveCost)} a stop over ${res.stopCount} stop${res.stopCount === 1 ? "" : "s"}.${res.stopCount > 1 ? ` One trip for all ${res.stopCount} instead of ${res.stopCount} trips saves <b>${money(res.bundleSavings)}</b>.` : ""}
        </p>
      </div>`;
  }

  /* no list longer than a few phone screens (22 Dec 2026, second room): past n rows, the rest wait behind Show all */
  const unfolded = new Set();
  function fold(box, sel, n, what) {
    const rows = [...box.querySelectorAll(sel)]; if (rows.length <= n || unfolded.has(box.id)) return;
    rows.slice(n).forEach((r) => { r.hidden = true; });
    box.append(h("button.btn.quiet.small.qm-fold", { type: "button", onclick: (e) => { unfolded.add(box.id); rows.forEach((r) => { r.hidden = false; }); e.currentTarget.remove(); } }, `Show all ${rows.length} ${what}`));
  }

  function paint() {
    const stops = S.list("stops");
    const openStops = stops.filter((s) => s && !s.done);
    const stockView=stockSnapshot();
    const stock = stockView.rows.filter(r=>!r.archived);
    const deficits = C.parDeficits(stock);
    const mpg = garageMpg();
    const bakStops = openStops.filter((s) => s.corridor === "bakersfield").length;
    const bakEval = C.evaluateRun({ corridorId: "bakersfield", mpg, stopCount: Math.max(1, bakStops) });
    const xs = crossPillarSignals();

    /* only what there is (22 Dec 2026, second room): no tiles counting nothing */
    const tiles = [
      openStops.length ? ["Stops to pick up", openStops.length] : null,
      deficits.length ? ["Below par", deficits.length] : null,
      bakStops > 1 && bakEval.bundleSavings > 0 ? ["Saved by one Bakersfield trip", money(bakEval.bundleSavings)] : null,
      xs.pkg.coverageKnown && xs.pkg.shortfall > 0 ? ["Boxes short for what you're selling", xs.pkg.shortfall] : null,
    ].filter(Boolean);
    $("#qm-kpis").innerHTML = tiles.map(([k, v]) => `<div class="qm-kpi"><span class="stat-k">${esc(k)}</span><b class="num">${esc(v)}</b></div>`).join("");
    $("#qm-copy-row").hidden = !openStops.length;

    // Corridors: only the ones with stops on them
    const corBox = $("#qm-corridors");
    corBox.innerHTML = "";
    if (activeCorridorFilter !== "all") {
      const fc = C.CORRIDORS.find((c) => c.id === activeCorridorFilter);
      corBox.append(h("div.row", h("span.pill", null, `Showing ${fc ? CORNAME[fc.id] || fc.name : activeCorridorFilter}`), h("button.btn.quiet.small", { type: "button", onclick: () => { activeCorridorFilter = "all"; paint(); notify(); } }, "Show every route")));
    }
    let shown = 0;
    for (const cor of C.CORRIDORS) {
      if (activeCorridorFilter !== "all" && activeCorridorFilter !== cor.id) continue;
      const items = openStops.filter((s) => s.corridor === cor.id);
      if (!items.length && activeCorridorFilter !== cor.id) continue;
      shown++;
      const ev = C.evaluateRun({ corridorId: cor.id, mpg, stopCount: Math.max(1, items.length) });
      const card = h("div.qm-corridor" + (activeCorridorFilter === cor.id ? ".active-filter" : ""), { "data-cor": cor.id },
        h("div.qm-cor-head", null,
          h("span", null, h("b", null, CORNAME[cor.id] || cor.name), h("br"), h("span.stat-s", null, `${cor.hubs}${cor.roundTripMiles ? ` · ${cor.roundTripMiles} miles there and back · about ${money(ev.tripCost)} to drive` : ""}`)),
          items.length ? h("span.pill", null, `${items.length} stop${items.length === 1 ? "" : "s"}`) : null
        )
      );
      if (!items.length) {
        card.append(h("p.empty", null, "Nothing queued on this route."));
      } else {
        items.forEach((st) => {
          card.append(h("div.kv", { "data-stop": st.id },
            h("span", null, h("b", null, st.item), st.qty == null ? " · quantity unknown" : st.unit ? ` × ${st.qty} ${st.unit}` : st.qty > 1 ? ` × ${st.qty}` : "", st.store ? h("span.stat-s", null, ` · ${st.store}`) : null),
            h("span.row-actions", null,
              h("button.btn.quiet.small", { type: "button", onclick: () => pickedUp(st.id) }, "Picked up"),
              h("button.btn.quiet.small", { type: "button", "aria-label": `Remove ${st.item}`, onclick: () => removeStop(st.id) }, "Remove")
            )
          ));
        });
      }
      corBox.append(card);
    }
    if (!shown) corBox.append(h("p.empty", null, "Nothing queued yet. Add what you need below and it waits here for the next trip down."));

    // Scheduled runs
    const runs = S.list("runs").slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const today = day();
    $("#qm-runs-list").innerHTML = runs.map((r) => {
      const cor = C.CORRIDORS.find((c) => c.id === r.corridor) || C.CORRIDORS[0];
      const state = r.ranAt ? `<span class="pill good">done ${esc(r.ranAt)}${r.closed ? ` · ${r.closed} stop${r.closed === 1 ? "" : "s"} picked up` : ""}</span>` : r.date < today ? `<span class="pill soon">past</span>` : "";
      const ran = !r.ranAt && r.date <= today ? `<button class="btn small" type="button" data-rran="${esc(r.id)}">Done the run</button>` : "";
      return `<div class="kv"><span><b>${esc(r.date)}</b> · ${esc(CORNAME[cor.id] || cor.name)}${r.note ? ` · ${esc(r.note)}` : ""} ${state}</span><span class="row-actions">${ran}<button class="btn quiet small" type="button" data-rdel="${esc(r.id)}">Remove</button></span></div>`;
    }).join("") || `<p class="empty">No run planned yet.</p>`;
    $("#qm-runs-list").querySelectorAll("[data-rran]").forEach((b) => (b.onclick = () => ranIt(b.dataset.rran)));
    $("#qm-runs-list").querySelectorAll("[data-rdel]").forEach((b) => (b.onclick = () => {
      const id = b.dataset.rdel;
      S.remove("runs", id);
      if (window.PB) PB.deadlines.unpublish("quartermaster", id);
      paint(); notify();
    }));

    // Stock register: distinguish unknown observations from numerical zero.
    const stBox = $("#qm-stock-list");
    stBox.innerHTML = "";
    const writable=!!stockWriter&&!stockWriterError&&stockView.ok&&!stockBusy;
    $("#qm-stock-form").querySelector('button[type="submit"]').disabled=!writable;
    $("#qm-stock-status").textContent=stockView.ok?(stockWriterError||(!stockWriter?"Getting your stock…":stock.length?stock.length+" item"+(stock.length===1?"":"s")+" on the shelf list":"")):(stockView.error||"Inventory unavailable. Original data preserved.");
    const visible=stockView.rows.filter(it=>!it.archived||$("#qm-show-archived").checked);
    if(!visible.length)stBox.append(h("p.empty",null,stockView.ok?"Nothing on the shelf list yet. Add the first thing you keep stocked.":"Inventory held for review."));
    visible.forEach(it=>{
      const low=knownCount(it.onHand)&&knownCount(it.par)&&it.onHand<it.par;
      const journal=Object.hasOwn(it,"procurement");
      const last=Array.isArray(it.stockAudit)&&it.stockAudit.length?it.stockAudit[it.stockAudit.length-1]:null;
      const observed=typeof it.observedAt==="string"&&it.observedAt?"Observed "+it.observedAt.slice(0,10):"Observation date unknown";
      stBox.append(h("div.kv"+(low?".qm-par-low":""),null,
        h("span",null,h("b",null,it.name||"Unnamed stock")," ",h("span.pill"+(low?".soon":""),null,observationText(it)+(knownCount(it.par)?" / "+it.par+" target":" / target unknown")),h("br"),
          h("span.stat-s",null,`${it.category||"Uncategorized"} · ${it.location||"Bin unknown"} · ${observed}${it.archived?" · Archived":""}${it.source==="owner-observation"?" · Your count":" · Older count, not checked"}`),
          last?h("p.stat-s",null,"Last adjustment: "+last.reason):null),
        h("span.row-actions",null,
          !it.archived?h("button.btn.quiet.small",{type:"button",disabled:!writable||journal,onclick:()=>openStockEdit(it,stockView.raw)},"Adjust count"):null,
          !it.archived&&low?h("button.btn.quiet.small",{type:"button",onclick:()=>{
            const need=Math.max(1,it.par-it.onHand);
            if(S.list("stops").some(x=>!x.done&&x.stockId===it.id)){toast("This stock item is already on a run");return;}
            if(S.list("stops").some(x=>!x.done&&!x.stockId&&x.item==="Restock "+it.name)){toast("Review the similarly named legacy stop first.");return;}
            S.add("stops",{item:"Restock "+it.name,corridor:it.corridor||"bakersfield",store:it.category||"Supply",qty:need,unit:it.unit??null,stockId:it.id,source:"par",done:false});
            paint();notify();
          }},"Queue restock"):null,
          h("button.btn.quiet.small",{type:"button",disabled:!writable||journal,onclick:()=>{
            const kind=it.archived?"restore":"archive";
            if(!it.archived&&!confirm("Archive this stock item? Its observations will be retained."))return;
            writeStock({kind,stockId:it.id,expectedRaw:stockView.raw,input:{at:new Date().toISOString()}});
          }},it.archived?"Restore":"Archive")
        )));
    });
    fold(stBox, ".kv", 12, "items");

    // Cross-Pillar Sync Feed
    const syncBox = $("#qm-sync-out");
    syncBox.innerHTML = "";

    // Odyssey piggyback card
    const nextTrip = xs.trips[0];
    syncBox.append(h("div.qm-corridor", null,
      h("div.qm-cor-head", null, h("b", null, "Your next trip down"), h("span.pill", null, nextTrip ? nextTrip.start : "No trip dated")),
      h("p.stat-s", null, nextTrip ? `${nextTrip.name || nextTrip.dest} (${nextTrip.start}) . Tick "already driving down" under Drive or ship and the errands cost about 6 extra miles.` : "No trip down is dated in Odyssey yet.")
    ));

    /* Garage: services falling due in the next 60 days, read from the deadline bus Garage publishes to (Garage stays the owner of
       the schedule and the service; this only reads its published obligations). Each shows what the owner's manual says the
       service takes; queuing it adds a valley-run stop linked to the Garage schedule item (docs/architecture/RECORDS.md). */
    const horizon = (() => { const d = new Date(day() + "T12:00:00"); d.setDate(d.getDate() + 60); return d.toISOString().slice(0, 10); })();
    const dueG = window.PB && PB.deadlines ? PB.deadlines.list().filter((r) => r && r.source === "garage" && r.kind === "service" && !r.done && r.date <= horizon).sort((a, b) => a.date.localeCompare(b.date)) : [];
    const garageCard = h("div.qm-corridor", { id: "qm-garage-due" },
      h("div.qm-cor-head", null, h("b", null, "The car: services coming due"), h("span.pill", null, `${dueG.length} in 60 days`)),
      h("p.stat-s", null, dueG.length ? "What each service takes, as your manual states it. Part numbers are not on file, so match the filter at the counter." : "No Garage service falls due in the next 60 days on this device."));
    for (const r of dueG.slice(0, 6)) {
      const label = `${r.title}: ${r.needs || ""}`;
      const parsedGarage = window.PRec && PRec.parse(r.ref);
      const garageRef = parsedGarage && parsedGarage.pillar === "garage" && parsedGarage.collection === "schedule" && typeof r.date === "string" ? r.ref : null;
      const related = garageRef && window.PLinks ? PLinks.about(garageRef, "supplies-for").filter(l => l.peer && l.peer.found) : [];
      const queued = !!(garageRef && window.QM_INBOX && S.list("stops").some(x => x && !x.done && related.some(l => l.peer.id === x.id) && (x.requestKey === QM_INBOX.sourceKey(garageRef, r.date) || !x.requestKey)));
      garageCard.append(h("div.kv", { "data-due": r.ref || "" },
        h("span", null, h("b", null, r.title), h("br"), h("span.stat-s", null, `${r.date} · ${r.needs ? `${r.needs} (${r.needsSrc || "your manual"})` : "supplies not on file in Garage for this service"}`)),
        r.needs && garageRef ? h("button.btn.quiet.small", { type: "button", disabled: queued, onclick: () => {
          queueLinkedStop({item:label,corridor:"bakersfield",store:"Auto parts",qty:null,unit:null,source:"garage",sourceRef:garageRef,occurrence:r.date}, {kind:"supplies-for",label:"Service supplies",basis:"source",source:r.needsSrc || "owner's manual"});
        } }, queued ? "Queued" : "Queue supplies") : ""));
    }
    syncBox.append(garageCard);

    /* Hearth: materials still to buy for renovations not yet finished, read from Hearth's own list (Hearth stays the owner; this only
       reads). Queuing one adds a valley-run stop linked to the material, and Hearth's row shows it as on the run (Workflow B). */
    const hmRaw = localStorage.getItem("prometheus.hearth.materials");
    let hm = []; try { hm = JSON.parse(hmRaw || "[]"); } catch (_) { hm = []; }
    let hp = []; try { hp = JSON.parse(localStorage.getItem("prometheus.hearth.phases") || "[]"); } catch (_) { hp = []; }
    const finished = new Set((Array.isArray(hp) ? hp : []).filter((x) => x && x.status === "completed").map((x) => String(x.id)));
    // Muse's phone walk (11 Dec 2026): a done stop left its material "on a run" and open; only 8 of 13 rows showed; and before Hearth's
    // first visit the intake claimed nothing was left to buy. A material whose run stops are all done now counts as bought on a run
    // (Hearth still owns its status and shows "bought on a valley run"), every open row is listed, and an unopened Hearth is said so.
    const runsOf = (m) => window.PLinks && window.PRec ? PLinks.about(PRec.ref("hearth", "material", m.id), "supplies-for").filter((x) => x.peer && x.peer.found) : [];
    const pending = (Array.isArray(hm) ? hm : []).filter((m) => m && m.id && !["purchased", "installed", "on-site"].includes(m.status) && !finished.has(String(m.phase)));
    const bought = pending.filter((m) => { const r = runsOf(m); return r.length && r.every((x) => x.peer.status === "done"); });
    const toBuy = pending.filter((m) => !bought.includes(m));
    const onRun = new Set(toBuy.filter((m) => runsOf(m).length).map((m) => m.id));
    const hearthMats = h("div.qm-corridor", { id: "qm-hearth-mats" },
      h("div.qm-cor-head", null, h("b", null, "The house: materials still to buy"), h("span.pill", null, `${toBuy.length} open · ${onRun.size} on a run${bought.length ? ` · ${bought.length} bought` : ""}`)),
      h("p.stat-s", null, hmRaw == null ? "Hearth has not been opened on this device yet. Open Hearth once and its renovation materials appear here."
        : toBuy.length ? "From Hearth's renovation list. Quantities and prices are Hearth's; set them there." : "Nothing left to buy for the open renovations on this device."),
      bought.length ? h("p.stat-s", null, `${bought.length} bought on a valley run: `, h("a", { href: "../hearth/" }, "mark them purchased in Hearth"), ` (${bought.map((m) => m.name).join(", ")}).`) : null);
    for (const m of toBuy) {
      const label = `Hearth Phase ${m.phase}: ${m.name}${m.qty ? ` (${m.qty} ${m.unit || ""})` : ""}`.trim();
      hearthMats.append(h("div.kv", { "data-mat": m.id },
        h("span", null, h("b", null, m.name), h("br"), h("span.stat-s", null, `Phase ${m.phase} · ${m.category || "material"} · ${m.qty != null ? `${m.qty} ${m.unit || ""}` : "quantity not set in Hearth"}`)),
        h("button.btn.quiet.small", { type: "button", disabled: onRun.has(m.id), onclick: () => {
          const qty = typeof m.qty === "number" && Number.isFinite(m.qty) && m.qty > 0 ? m.qty : null;
          if (!window.PRec) { toast("Source reference unavailable."); return; }
          queueLinkedStop({item:label,corridor:"bakersfield",store:m.category === "lumber" ? "Lumber yard / Home Depot" : "Hardware store",qty,unit:typeof m.unit === "string" && m.unit.trim() ? m.unit : null,source:"hearth",sourceRef:PRec.ref("hearth","material",m.id)}, {kind:"supplies-for",label:"Renovation supply request",basis:"structural"});
        } }, onRun.has(m.id) ? "On a run" : "Queue")));
    }
    fold(hearthMats, "[data-mat]", 8, "materials");
    syncBox.append(hearthMats);

    // Hearth 37-row Deck Cut List intake
    const hearthCard = h("div.qm-corridor", null,
      h("div.qm-cor-head", null, h("b", null, "The deck: its cut list"), h("span.pill", null, `${xs.cutlist.length} line${xs.cutlist.length === 1 ? "" : "s"}`)),
      h("p.stat-s", null, "Lumber, Simpson Strong-Tie hardware and footing materials from the deck's cut list in Hearth, onto your Bakersfield run.")
    );
    if (xs.cutlist.length) {
      hearthCard.append(h("button.btn.quiet.small", {
        type: "button",
        onclick: () => {
          const existing = new Set(S.list("stops").map((x) => x.item));
          let added = 0;
          for (const row of xs.cutlist.slice(0, 8)) {
            const label = `Deck BOM: ${row.item} (${row.product})`;
            if (!existing.has(label)) {
              S.add("stops", { item: label, corridor: "bakersfield", store: "Bakersfield Lumber / Home Depot", qty: row.qty || 1, source: "hearth", done: false });
              added++;
            }
          }
          toast(added ? `${added} deck item${added === 1 ? "" : "s"} on the Bakersfield run` : "Those deck items are already queued");
          paint(); notify();
        },
      }, "Queue the first 8"));
    }
    syncBox.append(hearthCard);

    // Bastion expiring items
    const basCard = h("div.qm-corridor", null,
      h("div.qm-cor-head", null, h("b", null, "Emergency supplies running out"), h("span.pill", null, `${xs.bastion.length} flagged`)),
      h("p.stat-s", null, xs.bastion.length ? xs.bastion.map((b) => `${b.name} (${b.expiry || "qty 0"})`).slice(0, 4).join(" · ") : "Nothing in Bastion runs out in the next 45 days.")
    );
    if (xs.bastion.length) {
      basCard.append(h("button.btn.quiet.small", {
        type: "button",
        onclick: () => {
          let added = 0;
          const existing = new Set(S.list("stops").map((x) => x.item));
          xs.bastion.forEach((b) => {
            const label = `Bastion replace: ${b.name}`;
            if (!existing.has(label)) { S.add("stops", { item: label, corridor: "bakersfield", store: "Emergency restock", qty: Math.max(1, +b.qty || 1), source: "bastion", done: false }); added++; }
          });
          toast(`${added} replacement${added === 1 ? "" : "s"} queued`); paint(); notify();
        },
      }, "Queue the replacements"));
    }
    syncBox.append(basCard);

    // Agora packaging check
    const agCard = h("div.qm-corridor", null,
      h("div.qm-cor-head", null, h("b", null, "Boxes for what you're selling"), h("span.pill", null, `${xs.pkg.activeListings} listed / ${xs.pkg.shippingUnitsOnHand} mailers`)),
      h("p.stat-s", null, !xs.pkg.coverageKnown ? "Count your mailers and boxes under Stock, and this says whether you have enough for what's listed." : xs.pkg.shortfall > 0 ? `About ${xs.pkg.shortfall} boxes or mailers short if everything listed sells; check the sizes.` : "You have about enough boxes and mailers for what's listed; check the sizes.")
    );
    if (xs.pkg.shortfall > 0) {
      agCard.append(h("button.btn.quiet.small", {
        type: "button",
        onclick: () => {
          S.add("stops", { item: `Poly mailers / boxes for selling (${xs.pkg.shortfall} needed)`, corridor: "ship", store: "Bulk parcel supply", qty: xs.pkg.shortfall, source: "selling", done: false });
          toast("Boxes and mailers queued"); paint(); notify();
        },
      }, "Queue the boxes"));
    }
    syncBox.append(agCard);

    paintCalc();
    paintLumber();
  }

  function paintLumber() {
    const out = $("#qm-lumber-out");
    if (!out) return;
    const qty = +($("#ql-qty") && $("#ql-qty").value), lbs = +($("#ql-lbs") && $("#ql-lbs").value), occ = +($("#ql-occ") && $("#ql-occ").value);
    /* no example numbers (22 Dec 2026, second room): it answers once you give the boards' count and weight */
    if (!(qty > 0) || !(lbs > 0)) { out.innerHTML = `<p class="stat-s">Give how many boards and what each weighs, and this says whether they fit and whether one trip carries them.</p>`; return; }
    const fit = C.lumberFitCheck({ lengthFt: +($("#ql-len") && $("#ql-len").value) || 12, qty, lbsEach: lbs, occupantLbs: occ > 0 ? occ : 0 });
    out.innerHTML = `<div class="qm-verdict ${fit.overPayload || fit.redFlagRequired ? "ship" : ""}">
      <div class="stat-k">${esc(fit.fitMode.replace(/-/g, " "))}</div>
      <b>${fit.cargoLbs} lb of lumber${fit.totalLbs - fit.cargoLbs ? ` + ${fit.totalLbs - fit.cargoLbs} lb of people` : ""} = ${fit.totalLbs} of ${fit.payloadCapLbs} lb${fit.overPayload ? ` (split it over ${fit.tripsNeeded} trips)` : " (one trip carries it)"}</b>
      <p class="stat-s" style="margin:6px 0 0">${esc(fit.note)}</p>
    </div>`;
  }

  const copyBtn = $("#qm-copy-aisle");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const sheet = C.formatAisleRunSheet(S.list("stops"), activeCorridorFilter === "all" ? "All Corridors" : activeCorridorFilter);
      try {
        await navigator.clipboard.writeText(sheet.text);
        toast(`Copied ${sheet.groups.length}-aisle Valley Run checklist to clipboard`);
      } catch (_) {
        download(`valley_run_${day()}.txt`, sheet.text);
        toast("Saved aisle-sorted Valley Run sheet");
      }
    });
  }
  ["ql-len", "ql-qty", "ql-lbs", "ql-occ"].forEach((id) => {
    const el = $("#" + id);
    if (el) { el.addEventListener("input", paintLumber); el.addEventListener("change", paintLumber); }
  });

  /* one way to add a stop, used by the form here and the step in the room (room.js); it throws a plain message when it can't */
  function addStop({ item, corridor, store, qty }) {
    item = String(item || "").trim(); if (!item) throw Error("What is the stop for?");
    const q = qty == null || qty === "" ? 1 : +qty; if (!(q >= 1 && q <= 999)) throw Error("How many is 1 to 999");
    if (S.list("stops").some((x) => !x.done && x.item === item)) throw Error("That stop is already queued");
    const cor = C.CORRIDORS.some((c) => c.id === corridor) ? corridor : "bakersfield";
    const st = S.add("stops", { item, corridor: cor, store: String(store || "").trim(), qty: q, source: "manual", done: false });
    paint(); notify();
    return st;
  }
  function removeStop(id, quiet) {
    const list0 = S.list("stops"), at = list0.findIndex((x) => x && x.id === id), before = list0[at]; if (!before) return null;
    S.remove("stops", id); paint(); notify();
    const undo = () => { const all = S.list("stops"); if (!all.some((x) => x && x.id === id)) { all.splice(Math.min(at, all.length), 0, before); S.set("stops", all); } paint(); notify(); };
    if (!quiet) toast(`Took ${before.item} off the list`, 6000, undo);
    return undo;
  }
  function pickedUp(id) {
    const before = S.list("stops").find((x) => x.id === id); if (!before) return;
    S.update("stops", id, { done: true, doneAt: day() }); paint(); notify();
    toast(`Picked up: ${before.item}`, 6000, () => { S.update("stops", id, { done: !!before.done, doneAt: before.doneAt ?? null }); paint(); notify(); });
  }

  $("#qm-stop-form").addEventListener("submit", (e) => {
    e.preventDefault(); const f = e.target;
    try { const st = addStop({ item: f.item.value, corridor: f.corridor.value, store: f.store.value, qty: f.qty.value }); f.reset(); f.qty.value = 1; toast(`Queued: ${st.item}`, 6000, () => removeStop(st.id, true)); }
    catch (err) { const el = /many/.test(err.message) ? f.qty : f.item; if (el === f.qty) f.qty.closest("details").open = true; PK.need(el, err.message); }
  });

  function planRun({ corridor, date, note }) {
    const cor = C.CORRIDORS.find((c) => c.id === corridor && c.roundTripMiles > 0) || C.CORRIDORS[0];
    if (!date) throw Error("Pick the day of the run");
    if (date < PK.day()) throw Error(`${date} is already past: check the year`);   // Muse, 12 Dec 2026
    const r = S.add("runs", { corridor: cor.id, date, note: String(note || "").trim() });
    const title = `Valley Run: ${cor.name.split("(")[0].trim()}${r.note ? " · " + r.note : ""}`;
    if (window.PB) {
      PB.deadlines.publish({ title, date: r.date, source: "quartermaster", kind: "errand", ref: r.id });
      if (PB.events) PB.events.publish({ type: "quartermaster.run.planned", pillar: "quartermaster", ref: r.id, title: `${title} (${r.date})` });
    }
    paint(); notify();
    return r;
  }
  function unplanRun(id) {
    S.remove("runs", id);
    if (window.PB) PB.deadlines.unpublish("quartermaster", id);
    paint(); notify();
  }
  $("#qm-plan-form").addEventListener("submit", (e) => {
    e.preventDefault(); const f = e.target;
    try { const r = planRun({ corridor: f.corridor.value, date: f.date.value, note: f.note.value }); f.note.value = ""; toast(`On the calendar for ${r.date}`, 6000, () => unplanRun(r.id)); }
    catch (err) { PK.need(f.date, err.message); }
  });

  $("#qm-stock-form").addEventListener("submit", async e=>{
    e.preventDefault();if(stockBusy)return;const f=e.target,snapshot=stockSnapshot();if(!snapshot.ok)return toast(snapshot.error);
    const id=crypto.randomUUID();
    const input={id,name:f.elements.name.value,category:f.elements.category.value,location:f.elements.location.value,corridor:f.elements.corridor.value,onHand:fieldCount(f.elements.onHand),par:fieldCount(f.elements.par),unit:f.elements.unit.value.trim()||null,at:new Date().toISOString()};
    if(await writeStock({kind:"register",stockId:id,expectedRaw:snapshot.raw,input}))f.reset();
  });
  $("#qm-show-archived").addEventListener("change",()=>paint());
  function openStockEdit(it,raw){
    stockEdit={id:it.id,raw};
    const f=$("#qm-stock-edit-form");
    f.elements.count.value=knownCount(it.onHand)?String(it.onHand):"";
    f.elements.unit.value=it.unit||"";f.elements.reason.value="";
    $("#qm-stock-edit-current").textContent=(it.name||"Stock item")+" · "+observationText(it);
    $("#qm-stock-edit").showModal();f.elements.count.focus();
  }
  $("#qm-stock-edit-cancel").onclick=()=>$("#qm-stock-edit").close();
  $("#qm-stock-edit").addEventListener("close",()=>{stockEdit=null;});
  $("#qm-stock-edit-form").addEventListener("submit",async e=>{
    e.preventDefault();if(!stockEdit||stockBusy)return;const f=e.target;
    const edit=stockEdit;const input={id:crypto.randomUUID(),at:new Date().toISOString(),reason:f.elements.reason.value,count:fieldCount(f.elements.count),unit:f.elements.unit.value.trim()||null};
    const button=f.querySelector('button[type="submit"]');button.disabled=true;
    try{if(await writeStock({kind:"adjust",stockId:edit.id,expectedRaw:edit.raw,input}))$("#qm-stock-edit").close();}
    finally{button.disabled=false;}
  });

  $("#qc-stops").addEventListener("input", (e) => { e.target.dataset.mine = "1"; });
  ["qc-cor", "qc-mpg", "qc-gas", "qc-wear", "qc-ship", "qc-stops", "qc-piggy"].forEach((id) => {
    const el = $("#" + id);
    if (el) el.addEventListener("input", paintCalc);
    if (el) el.addEventListener("change", paintCalc);
  });

  $("#export").onclick = () => download(`quartermaster_${day()}.json`, S.dump());
  $("#import").onclick=async()=>{
    if(stockBusy)return;
    try{
      if(!navigator.locks?.request)throw Error("Import needs a secure browser with storage locks.");
      const prefix="prometheus.quartermaster.",keys=["stock","runs","stops"];
      const read=k=>localStorage.getItem(prefix+k);
      const before=Object.fromEntries(keys.map(k=>[k,read(k)]));
      const file=await pickFile();if(!file||stockBusy)return;
      const obj=JSON.parse(await file.text());
      if(obj?.pillar!=="quartermaster"||!obj.data||typeof obj.data!=="object"||Array.isArray(obj.data))throw Error("Not a Quartermaster export.");
      const {LOCK,readStock}=await import("./stock-writer.mjs");
      const updates=[];
      for(const [k,rows] of Object.entries(obj.data)){
        if(!keys.includes(k)||!Array.isArray(rows))throw Error("Unsupported import section. Original file and local records unchanged.");
        const existing=before[k]===null?[]:JSON.parse(before[k]);
        if(!Array.isArray(existing))throw Error("Current records require recovery review.");
        const ids=new Map();
        const merged=[];
        for(const row of [...existing,...rows]){
          if(!row||typeof row.id!=="string"||!row.id||Array.isArray(row))throw Error("Missing record identity.");
          if(k==="stops"&&typeof row.item!=="string"||k==="runs"&&typeof row.date!=="string")throw Error("Invalid stop or run.");
          if(ids.has(row.id)){
            if(ids.get(row.id)!==JSON.stringify(row))throw Error("Conflicting records. Nothing was replaced.");
            continue;
          }
          ids.set(row.id,JSON.stringify(row));merged.push(row);
        }
        if(existing.length!==new Set(existing.map(r=>r.id)).size)throw Error("Existing duplicate IDs require review.");
        if(merged.length===existing.length)continue;
        const next=JSON.stringify(merged);
        if(k==="stock"){
          const checked=readStock({getItem:()=>next});
          if(!checked.ok||merged.some(r=>Object.hasOwn(r,"procurement")))throw Error("Stock history needs a dedicated recovery review.");
        }
        updates.push({k,next,count:merged.length-existing.length});
      }
      if(!updates.length)return toast("No new records.");
      if(!confirm("Add new records only? "+updates.map(u=>u.count+" "+u.k).join(", ")))return;
      stockBusy=true;
      try{
        await navigator.locks.request(LOCK,{mode:"exclusive"},()=>{
          if(keys.some(k=>before[k]!==read(k)))throw Error("Records changed. Reopen the import.");
          const writes=[];
          try{
            for(const u of updates){
              if(read(u.k)!==before[u.k])throw Error();
              writes.push(u);localStorage.setItem(prefix+u.k,u.next);
              if(read(u.k)!==u.next)throw Error();
            }
            if(writes.some(u=>read(u.k)!==u.next))throw Error();
          }catch{
            for(const {k,next} of writes.reverse()){
              try{if(read(k)===next){if(before[k]===null)localStorage.removeItem(prefix+k);else localStorage.setItem(prefix+k,before[k]);}}catch{}
            }
            if(keys.some(k=>read(k)!==before[k])){stockWriterError="Import uncertain. Stop and check current records.";throw Error(stockWriterError);}
            throw Error("Import failed. Previous records verified.");
          }
        });
        toast("New records added and verified.");
      }finally{stockBusy=false;paint();notify();}
    }catch(err){toast(err.message);}
  };

  /* A run that happened (22 Dec 2026). A scheduled run stayed on the shared calendar as open after its day, and the stops it picked up
     stayed open until each was ticked one by one, so the queue never emptied after a trip. Ran it closes the run on the calendar and
     marks that corridor's open stops picked up, with an undo. */
  function ranIt(id, quiet) {
    const r = S.list("runs").find((x) => x.id === id); if (!r || r.ranAt) return;
    const open = S.list("stops").filter((x) => x && !x.done && x.corridor === r.corridor);
    for (const st of open) S.update("stops", st.id, { done: true, doneAt: r.date, doneOnRun: r.id });
    S.update("runs", r.id, { ranAt: r.date, closed: open.length });
    const dl = window.PB && PB.deadlines ? PB.deadlines.list().find((d) => d.source === "quartermaster" && d.ref === r.id) : null;
    if (dl) PB.deadlines.setDone(dl.id, true);
    paint(); notify();
    const undo = () => {
      for (const st of open) S.update("stops", st.id, { done: false, doneAt: null, doneOnRun: null });
      S.update("runs", r.id, { ranAt: null, closed: null });
      if (dl) PB.deadlines.setDone(dl.id, false);
      paint(); notify();
    };
    if (!quiet) toast(`Run done: ${open.length} stop${open.length === 1 ? "" : "s"} picked up`, 6000, undo);
    return { closed: open.length, items: open.map((x) => x.item), undo };
  }

  window.QUARTERMASTER = {
    onChange(fn) { listeners.add(fn); },
    ranIt, addStop, removeStop, planRun, unplanRun, name: (id) => CORNAME[id] || id,
    runs: () => S.list("runs").slice().sort((a, b) => String(a.date).localeCompare(String(b.date))),
    stops: () => S.list("stops").filter((x) => x && !x.done),
    low: () => C.parDeficits(stockRows()),
    corridors: C.CORRIDORS,
    verdict: (id, n) => C.evaluateRun({ corridorId: id, mpg: garageMpg(), stopCount: Math.max(1, n || 1), gasPrice: +$("#qc-gas").value || 4.85, wearPerMile: +$("#qc-wear").value || 0.14, shippingFee: +$("#qc-ship").value || 0 }),
    selectCorridor(id) { activeCorridorFilter = activeCorridorFilter === id ? "all" : id; paint(); notify(); },
    data() {
      const stops = S.list("stops").filter((s) => s && !s.done);
      const stock = stockRows();
      const deficits = C.parDeficits(stock);
      const mpg = garageMpg();
      const nodes = C.CORRIDORS.map((c) => {
        const n = stops.filter((s) => s.corridor === c.id).length;
        const ev = C.evaluateRun({ corridorId: c.id, mpg, stopCount: Math.max(1, n) });
        return { id: c.id, name: c.name.split("(")[0].trim(), miles: c.roundTripMiles, elevDrop: c.elevDropFt, count: n, savings: ev.bundleSavings, active: activeCorridorFilter === c.id };
      });
      return { openCount: stops.length, deficitCount: deficits.length, mpg, nodes, filter: activeCorridorFilter };
    },
  };

  tabs(app, () => paint());
  paint();
})();
