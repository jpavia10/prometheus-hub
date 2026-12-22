/* Selling Pipeline v3: shipping-only Marketplace ledger + Nov 2026 fee schedule + 1-tap FB Marketplace Shipping-Only copy generator + Predicted vs Actual ledger + 7d Stale Relist Radar + Shipping Supplies low-stock tracker. */
(function () {
  "use strict";
  const { $, h, money, day, toast, store, download, pickFile, field, G } = PK;
  const S = store("selling");
  const app = $("#app");
  field({ count: 900, at: [0.76, 0.32], scale: 0.24, glyph: (n) => [...G.line(Math.round(n * 0.5), -0.8, 0.4, 0.8, 0.4), ...G.line(Math.round(n * 0.5), -0.8, -0.4, 0.8, -0.4)] });
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const items = () => S.list("items");
  const orderKey="prometheus.selling.items", busKey="prometheus.bus.money";
  function durableList(key){const raw=localStorage.getItem(key),v=raw===null?[]:JSON.parse(raw);if(!Array.isArray(v))throw Error("Existing data is unreadable. No write attempted.");return v;}
  function persistOrder(before,patch){const all=durableList(orderKey),matches=all.filter(x=>x&&x.id===before.id);if(matches.length!==1||JSON.stringify(matches[0])!==JSON.stringify(before))throw Error("Listing changed. Reopen the current order.");const next=all.map(x=>x.id===before.id?{...x,...patch}:x);if(!S.set("items",next)||JSON.stringify(durableList(orderKey))!==JSON.stringify(next))throw Error("Order save could not be verified. Review before retrying.");}
  async function exclusive(work){if(!navigator.locks?.request)throw Error("This browser cannot safely coordinate order updates across tabs. Use a supported local browser.");return navigator.locks.request("prometheus.selling.order.v1",work);}


  /* Real draft pipeline seed (Sebastian, 2026-11-14): Joseph's 2026-10-14 Marketplace draft
     batch (MLT-001..004) as staged ledger lines at the FLOOR of each draft ask band, with the
     blocker in the title. Seeds once, only into an empty pipeline; the flag keeps a later
     delete-everything from resurrecting drafts. Prices are draft bands — see the goal panel. */
  const PIPE = window.SELLING_PIPELINE || null;
  if (PIPE && !S.get("pipelineSeedV1")) {
    if (!items().length) {
      for (const s of PIPE.skus) S.add("items", { date: "2026-10-14", title: s.seedTitle, batch: s.sku, price: s.low, feePct: 10, feeFixed: 0, shipEst: 0, packaging: 0, stage: "staged" });
    }
    S.set("pipelineSeedV1", 1);
  }

  /* SEL-GEM-04 (2026-11-17): presets now derive from SELLING.FEES (calc.js) — the six
     verified Nov 2026 schedules with their piecewise rules and source URLs. Picking a
     preset fills the editable fee fields with the headline rate AND arms the rule
     (min fee / under-$15 flat / $7,500 cap) for the preview and the staged item. */
  const BASE_PRESETS = Object.entries(SELLING.FEES).map(([key, r]) => ({
    rule: key, pct: r.pct, fixed: r.fixed || 0, url: r.url,
    label: `${r.label} — ${key === "poshmark" ? "$2.95 under $15, else 20%" : key === "ebay" ? "13.6% + $0.40 ($0.30 ≤ $10), 2.35% over $7,500" : key === "facebook" ? "10% ($0.80 min)" : key === "offerup" ? "12.9% ($1.99 min)" : key === "swappa" ? "6.49% + $0.49" : "10%"}`,
  }));
  let presets = [...BASE_PRESETS];
  const daysBetween = (d1, d2) => Math.round((new Date(d2 + "T12:00:00") - new Date(d1 + "T12:00:00")) / 864e5);

  app.innerHTML = `
    <style>.selling-order-dialog{width:min(520px,94vw);max-height:88vh;overflow:auto;padding:24px;border:1px solid var(--line);border-radius:16px;background:var(--bg-2,#101821);color:var(--ink,#eee);box-shadow:0 20px 80px #0009}.selling-order-dialog::backdrop{background:#060a11c9}.selling-order-dialog h2{margin:0;font-size:24px}.selling-order-dialog input,.selling-order-dialog button{min-height:48px}.selling-order-dialog [role=status]{overflow-wrap:anywhere}</style>
    <section class="grid">
      <div class="glass lit span-12"><h2>The $20,000 Payoff — Draft Pipeline</h2><div id="s-goal"></div></div>
      <div class="glass span-4"><h2>Pipeline Totals</h2><div id="s-sum"></div></div>
      <div class="glass span-4"><h2>Predicted vs Actual Drift</h2><div id="s-drift"></div></div>
      <div class="glass lit span-4"><h2>7-Day Stale Relist Radar</h2><div id="s-stale"></div></div>

      <div class="glass span-6"><h2>Stage an Item</h2>
        <form class="form" id="s-form">
          <label class="f wide">Title<input name="title" required maxlength="120" placeholder="Sony A6000 Kit, Garmin Watch…"></label>
          <label class="f">Batch<input name="batch" maxlength="30" placeholder="MLT-004"></label>
          <label class="f">List price $<input name="price" type="number" step="0.01" min="0" required></label>
          <label class="f">Fee %<input name="feePct" type="number" step="0.05" min="0" placeholder="%" required></label>
          <label class="f">Per-order fee $<input name="feeFixed" type="number" step="0.01" min="0" value="0"></label>
          <label class="f wide">Platform preset (Nov 2026)<select id="s-fee-preset"></select></label>
          <label class="f">Est. shipping $<input name="shipEst" type="number" step="0.01" min="0" value="0"></label>
          <label class="f">Packaging $<input name="packaging" type="number" step="0.01" min="0" value="0"></label>
          <div class="wide note" id="s-preview"></div>
          <button class="btn" type="submit">Stage it</button>
        </form>
        <p class="note" id="s-fee-note">Shipping-only pipeline: zero local-pickup risk.</p>
      </div>

      <div class="glass span-6"><h2>FB Marketplace "Shipping-Only" Copy Generator</h2>
        <p class="sub">Tap "Listing text" on an item below. Fill in what you have checked, then copy it.</p>
        <textarea id="s-copy-box" rows="6" aria-label="Listing text for Facebook Marketplace" placeholder="Tap &quot;Listing text&quot; on an item below." style="width:100%;margin-bottom:8px"></textarea>
        <div class="row-actions"><button class="btn small" id="s-copy-btn" type="button">Copy Listing Text</button></div>
      </div>

      <div class="glass span-6"><h2>Batch Net Summary</h2><div id="s-batches"></div></div>
      <div class="glass span-6"><h2>Shipping Supplies Low-Stock Watch</h2>
        <form class="form" id="s-sup-form">
          <label class="f">Supply item<input name="name" required maxlength="50" placeholder="Bubble mailers #2, 12x9 boxes"></label>
          <label class="f">On hand<input name="qty" type="number" min="0" placeholder="qty" required></label>
          <label class="f">Reorder min<input name="min" type="number" min="1" placeholder="qty" required></label>
          <button class="btn small" type="submit">Save supply</button>
        </form>
        <div id="s-sup-list" style="margin-top:8px"></div>
      </div>

      <div class="glass span-12"><h2>Inventory Pipeline</h2><div id="s-list"></div></div>
    </section>`;

  /* Only what is recorded (22 Dec 2026, Joseph: Agora wrote "Clean, tested & ready to ship" for laptops on hold and untested). The title,
     the asking price and the channel he set (shipping only) are his; what he has checked about the item is his to write in the gap. */
  function buildFbCopy(title, price) {
    return `${title} — $${Number(price || 0).toFixed(2)}\n\n• [What you've checked: condition, what's included, any marks]\n• Shipping only, tracked. No local pickup.`;
  }
  $("#s-copy-btn").onclick = async () => {
    const text = $("#s-copy-box").value;
    if (!text.trim()) { toast('Tap "Listing text" on an item first'); return; }
    const gap = text.indexOf("[What you've checked"); if (gap >= 0) { const box = $("#s-copy-box"); box.focus(); box.setSelectionRange(gap, text.indexOf("]", gap) + 1); toast("Fill in what you have checked first"); return; }
    try { await navigator.clipboard.writeText(text); toast("Copied shipping-only listing copy!"); }
    catch (_) { $("#s-copy-box").select(); document.execCommand("copy"); toast("Copied text!"); }
  };

  function fillPresets() {
    $("#s-fee-preset").innerHTML = `<option value="">Custom fee</option>` + presets.map((p, i) => `<option value="${i}">${esc(p.label)}</option>`).join("");
  }
  function updatePreview() {
    const f = $("#s-form"), price = +f.price.value || 0, feePct = SELLING.parseFeePct(f.feePct.value), feeFixed = +f.feeFixed.value || 0, ship = +f.shipEst.value || 0, pack = +f.packaging.value || 0;
    const ruleKey = f.dataset.rule || "";
    const hasRule = Boolean(ruleKey && SELLING.FEES[ruleKey]);
    if (!(price > 0)) { $("#s-preview").innerHTML = ""; return; }
    const rows = Object.entries(SELLING.FEES).map(([k, r]) => {
      const fee = SELLING.feeFor(r, price), n = Math.round((price - fee - ship - pack) * 100) / 100;
      return `<tr${k === ruleKey ? " class=\"sel\"" : ""}><td><a href="${r.url}" target="_blank" rel="noopener">${esc(r.label)}</a></td><td>${money(fee)}</td><td class="${n >= 0 ? "up" : "down"}">${money(n)}</td></tr>`;
    }).join("");
    let headline;
    if (hasRule || feePct !== null) {
      const estFee = hasRule ? SELLING.feeFor(SELLING.FEES[ruleKey], price) : Math.round((price * (feePct / 100) + feeFixed) * 100) / 100;   // the same fee the ledger counts once it is staged (SELLING.predicted)
      const net = Math.round((price - estFee - ship - pack) * 100) / 100;
      headline = `Projected fee: <b>${money(estFee)}</b> · Projected net: <b class="${net >= 0 ? "up" : "down"}">${money(net)}</b>`;
    } else {
      headline = `Projected fee: <b>—</b> · Enter a Fee % or pick a platform preset to estimate net.`;
    }
    $("#s-preview").innerHTML = `${headline}
      <table class="fee-cmp"><thead><tr><th>Platform (Nov 2026 schedule)</th><th>Fee</th><th>Net</th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  function paint() {
    const t = day(), list = items(), sum = SELLING.summarize(list);
    // $20K payoff goal panel: draft truth from pipeline-data.js, independent of ledger stages.
    if (PIPE) {
      const g = PIPE.goal;
      const pct = (v) => Math.round((v / g.monthlyPayment) * 100);
      const gp = (v) => (v / g.target) * 100;            // position on the $20,000 gauge
      const gz = (v) => Math.min(100, (v / 1000) * 100); // position on the magnified first-$1,000 strip
      $("#s-goal").innerHTML =
        `<div class="goal-head">`
        + `<div class="goal-fig hero"><span class="stat-k">Still to go after this batch</span><b>${money(g.target - g.draftHigh, 0)}–${money(g.target - g.draftLow, 0)}</b></div>`
        + `<div class="goal-fig"><span class="stat-k">Payoff target</span><b>${money(g.target, 0)}</b></div>`
        + `<div class="goal-fig"><span class="stat-k">Draft pipeline · batch 2026-10-14</span><b>${money(g.draftLow, 0)}–${money(g.draftHigh, 0)}+</b></div>`
        + `</div>`
        + `<div class="gauge"><div class="gauge-track">`
        + `<div class="gauge-band" style="left:${gp(g.draftLow)}%;width:${Math.max(0.6, gp(g.draftHigh) - gp(g.draftLow))}%"></div>`
        + `<div class="gauge-mark start" style="left:${gp(g.monthlyPayment)}%" data-lbl="one payment · ${money(g.monthlyPayment, 0)}"></div>`
        + `</div><div class="gauge-scale"><span>$0</span><span>${money(g.target * 0.25, 0)}</span><span>${money(g.target * 0.5, 0)}</span><span>${money(g.target * 0.75, 0)}</span><span>${money(g.target, 0)}</span></div></div>`
        + `<div class="gauge-zoom"><span class="stat-k">The first $1,000 — magnified ×20</span>`
        + `<div class="gauge"><div class="gauge-track">`
        + `<div class="gauge-band" style="left:${gz(g.draftLow)}%;width:${gz(g.draftHigh) - gz(g.draftLow)}%"></div>`
        + `<div class="gauge-mark end" style="left:${gz(g.monthlyPayment)}%" data-lbl="one payment"></div>`
        + `</div><div class="gauge-scale"><span>$0</span><span>$500</span><span>$1,000</span></div></div></div>`
        + `<p class="gauge-note">Drawn at true linear scale: the whole first batch is the sliver at the far left of the top gauge. No fake fullness — the board's job is watching the sliver grow.</p>`
        + `<div class="pace"><div class="pace-lbl">Pace — one ${esc(g.paymentLabel)} is <b>${money(g.monthlyPayment)}</b>; this batch covers <b>≈ ${pct(g.draftLow)}–${pct(g.draftHigh)}% of one payment</b></div>`
        + `<div class="pace-track"><div class="pace-band" style="left:${pct(g.draftLow)}%;width:${pct(g.draftHigh) - pct(g.draftLow)}%"></div></div></div>`
        + `<div class="mlt-grid">`
        + PIPE.skus.map((s) => `<div class="mlt-card${s.state === "parked" ? " parked" : ""}"><div class="mlt-top"><span class="mlt-sku">${esc(s.sku)}</span><span class="mlt-state">${esc(s.state.toUpperCase())}</span></div><div class="mlt-title">${esc(s.title)}</div><div class="mlt-band">${esc(s.band)}</div><p class="mlt-blocker"><b>${s.state === "parked" ? "Why parked" : "Blocker"}</b>${esc(s.blocker)}</p></div>`).join("")
        + `</div>`
        + `<p class="note">${esc(g.source)} Channel: ${esc(g.channel)}. Nothing here is listed or published — drafts finalize only after photos and facts.</p>`;
    } else {
      $("#s-goal").innerHTML = `<p class="empty">No draft pipeline loaded.</p>`;
    }
    $("#s-sum").innerHTML = SELLING.STAGES.map((s) => `<div class="kv"><span>${s}</span><b>${sum.counts[s] || 0}</b></div>`).join("")
      + `<div class="kv"><span>Predicted net (listed + sold)</span><b>${money(sum.predictedNet)}</b></div>`
      + `<div class="kv"><span>Realized net (shipped + closed)</span><b>${money(sum.realizedNet)}</b></div>`
      + (window.PB ? `<div class="kv"><span>Money bus sales total</span><b>${money(Math.max(0, PB.money.total("sale")))}</b></div>` : "");

    // Predicted vs Actual accuracy ledger
    const completed = list.filter((it) => it.soldPrice != null);
    let predSum = 0, realSum = 0;
    const dRows = completed.slice(0, 6).map((it) => {
      const p = SELLING.predicted(it), r = SELLING.actual(it);
      if (p != null && r != null) { predSum += p; realSum += r; }
      const diff = p != null && r != null ? r - p : null;
      return `<div class="kv"><span>${esc(it.title)}</span><b>${r != null ? money(r) : "—"}${diff != null ? ` <small class="${diff >= 0 ? "up" : "down"}">(${diff >= 0 ? "+" : ""}${money(diff)})</small>` : ""}</b></div>`;
    });
    $("#s-drift").innerHTML = completed.length
      ? dRows.join("") + `<div class="kv"><span>Net estimation accuracy (${completed.length} closed)</span><b class="${realSum - predSum >= 0 ? "up" : "down"}">${realSum - predSum >= 0 ? "+" : ""}${money(realSum - predSum)}</b></div>`
      : `<p class="empty">Mark an item sold/shipped to audit estimated vs actual net proceeds.</p>`;

    // 7-day Stale Relist Radar
    const stale = list.filter((it) => it.stage === "listed" && daysBetween(it.listedDate || it.date || (it.at || t).slice(0, 10), t) >= 7);
    const sEl = $("#s-stale"); sEl.innerHTML = "";
    if (!stale.length) sEl.innerHTML = `<p class="empty">Zero listed items &ge;7 days old.</p>`;
    else stale.forEach((it) => {
      const age = daysBetween(it.listedDate || it.date || (it.at || t).slice(0, 10), t);
      sEl.append(h("div.kv", null, h("span", null, h("b.warn", null, `${age}d`), " · ", it.title), h("button.btn.quiet.small", { type: "button", onclick: () => { S.update("items", it.id, { listedDate: t }); toast("Relist timer reset"); paint(); } }, "Relisted")));
    });

    // Supplies watch
    const sups = S.list("supplies"), supEl = $("#s-sup-list"); supEl.innerHTML = "";
    if (!sups.length) supEl.innerHTML = `<p class="empty">No shipping supplies tracked yet.</p>`;
    else sups.forEach((sp) => {
      const low = Number.isFinite(+sp.min) && +sp.min >= 1 && sp.qty != null && sp.qty !== "" && Number.isFinite(+sp.qty) && +sp.qty <= +sp.min;
      supEl.append(h("div.kv", null,
        h("span", null, h("b", { className: low ? "down" : "" }, sp.name), low ? " [LOW STOCK]" : ""),
        h("span.row-actions", null,
          h("button.btn.quiet.small", { type: "button", "aria-label": `One less ${sp.name}`, onclick: () => { S.update("supplies", sp.id, { qty: Math.max(0, (+sp.qty || 0) - 1) }); paint(); } }, "-1"),
          h("b", null, String(sp.qty)),
          h("button.btn.quiet.small", { type: "button", "aria-label": `One more ${sp.name}`, onclick: () => { S.update("supplies", sp.id, { qty: (+sp.qty || 0) + 1 }); paint(); } }, "+1"),
          h("button.btn.quiet.small", { type: "button", "aria-label": `Remove ${sp.name}`, onclick: () => { S.remove("supplies", sp.id); paint(); } }, h("span", { "aria-hidden": "true" }, "×"))
        )
      ));
    });

    // Batch summary
    const byBatch = {};
    for (const it of list) {
      const k = (it.batch || "Unbatched").trim() || "Unbatched";
      if (!byBatch[k]) byBatch[k] = { count: 0, gross: 0, net: 0 };
      const n = it.soldPrice != null ? SELLING.actual(it) : SELLING.predicted(it);
      byBatch[k].count++; byBatch[k].gross += +(it.soldPrice != null ? it.soldPrice : it.price) || 0; if (n != null) byBatch[k].net += n;
    }
    const batchRows = Object.entries(byBatch).map(([k, v]) => `<div class="kv"><span><b>${esc(k)}</b> (${v.count} items · ${money(v.gross)})</span><b>${money(v.net)} net</b></div>`);
    const bTotals = Object.values(byBatch).reduce((a, v) => ({ count: a.count + v.count, gross: a.gross + v.gross, net: a.net + v.net }), { count: 0, gross: 0, net: 0 });
    $("#s-batches").innerHTML = batchRows.length
      ? batchRows.join("") + `<div class="ledger-total"><span>All batches · ${bTotals.count} items · ${money(bTotals.gross)}</span><span class="ledger-net">${money(bTotals.net)} net</span></div>`
      : `<p class="empty">No batches yet.</p>`;

    const el = $("#s-list"); if (!list.length) { el.innerHTML = `<p class="empty">Nothing staged yet.</p>`; return; }
    el.innerHTML = "";
    for (const it of list) {
      const pred = SELLING.predicted(it), realNet = SELLING.actual(it), real = realNet != null ? { net: realNet } : null;
      el.append(h("div.item", null,
        h("h3", null, h("span.t", null, it.title), h("span.stage st-" + it.stage, null, it.stage)),
        h("div.stat-s", null, `${it.batch ? it.batch + " · " : ""}list ${money(it.price)} · est net ${pred != null ? money(pred) : "—"}${real && real.net != null ? ` · actual ${money(real.net)}` : ""}${it.tracking ? ` · ${it.tracking}` : ""}${it.busRecorded ? " · on bus" : ""}`),
        h("div.row-actions", { style: "margin-top:6px" },
          h("button.btn.quiet.small", { type: "button", onclick: () => { const b = blockerOf(it); if (b) { toast("On hold: " + b.text); return; } $("#s-copy-box").value = buildFbCopy(cleanTitle(it), it.price); toast("Listing text is above"); } }, "Listing text"),
          SELLING.nextStage(it.stage) ? h("button.btn.quiet.small", { type: "button", onclick: () => advance(it, SELLING.nextStage(it.stage)) }, `→ ${SELLING.nextStage(it.stage)}`) : null,
          it.stage === "shipped" || it.stage === "closed" ? (it.busRecorded ? h("span.stat-s",null,"Payout confirmed") : it.orderVersion===1 ? h("button.btn.small", { type: "button", onclick: () => recordPayout(it) }, "Confirm payout") : h("span.stat-s",null,"Legacy payout · reconcile separately")) : null,
          ["staged","listed"].includes(it.stage) && !it.orderId && !it.busRecorded ? h("button.btn.quiet.small", { type: "button", onclick: () => { if (confirm("Remove " + it.title + "?")) { S.remove("items", it.id); paint(); } } }, "Remove") : null
        )
      ));
    }
  }

  function orderDialog(it,heading,fields,detail,commit){
    const dialog=h("dialog.selling-order-dialog",{"aria-label":heading});
    const form=h("form.form",null,h("h2.wide",null,heading),h("p.wide",null,it.title),h("p.sub.wide",null,detail));
    for(const f of fields){const input=h("input",{name:f.name,type:f.type||"text",value:f.value??"",required:!!f.required,maxLength:f.maxLength||100});if(f.type==="number"){input.min="0";input.step="0.01";}form.append(h("label.f.wide",null,f.label,input));}
    const status=h("p.sub.wide",{role:"status"},"No changes until you confirm.");
    const save=h("button.btn",{type:"submit"},"Confirm"),cancel=h("button.btn.quiet",{type:"button",onclick:()=>dialog.close()},"Cancel");
    form.append(status,save,cancel);dialog.append(form);document.body.append(dialog);
    dialog.addEventListener("close",()=>dialog.remove(),{once:true});dialog.addEventListener("cancel",e=>{if(save.disabled)e.preventDefault();});
    form.addEventListener("submit",async e=>{e.preventDefault();if(save.disabled)return;save.disabled=true;cancel.disabled=true;status.textContent="Verifying local save…";try{await commit(Object.fromEntries(new FormData(form)));dialog.close();paint();}catch(err){status.textContent=err.message||"Save could not be verified.";save.disabled=false;cancel.disabled=false;}});
    dialog.showModal();cancel.focus();
  }
  function advance(it,stage){
    const t=day(),fields=stage==="sold"?[
      {name:"price",label:"Actual sale price ($)",type:"number",value:it.price,required:true},
      {name:"saleDate",label:"Sale date",type:"date",value:t,required:true},
      {name:"shipBy",label:"Ship-by date",type:"date",value:t,required:true}
    ]:stage==="shipped"?[
      {name:"shipDate",label:"Actual shipment date",type:"date",value:t,required:true},
      {name:"tracking",label:"Tracking locator (optional)",value:it.tracking||""},
      {name:"fee",label:"Actual marketplace fee ($)",type:"number",required:true},
      {name:"shipping",label:"Actual postage ($)",type:"number",required:true},
      {name:"packaging",label:"Actual packaging cost ($)",type:"number",required:true}
    ]:[];
    orderDialog(it,"Mark "+stage,fields,"This records an action you already performed. No marketplace action, postage purchase or payment is initiated.",values=>exclusive(()=>{
      const result=SELLING.orderTransition(it,stage,values,day());if(!result.ok)throw Error(result.error);
      persistOrder(it,result.patch);
      if(window.PB&&stage==="sold")PB.deadlines.publish({title:"Marketplace shipment",date:result.patch.shipBy,source:"selling",kind:"ship",ref:it.id});
      if(window.PB&&stage==="shipped")PB.deadlines.unpublish("selling",it.id);
      toast("Order saved: "+stage);
    }));
  }
  function recordPayout(it){
    let initial;try{initial=SELLING.payoutPlan(it,durableList(busKey));if(!initial.ok)throw Error(initial.error);}catch(err){toast(err.message);return;}
    orderDialog(it,"Confirm received payout",[],"Record "+money(initial.amount)+" net in the local Hub money bus. Only confirm money already received; no transfer or Midas write.",()=>exclusive(()=>{
      const current=durableList(orderKey).filter(x=>x&&x.id===it.id);if(current.length!==1||JSON.stringify(current[0])!==JSON.stringify(it))throw Error("Listing changed. Reopen the order.");
      if(!window.PB)throw Error("Local money bus is unavailable.");
      const durable=durableList(busKey),plan=SELLING.payoutPlan(it,durable);if(!plan.ok)throw Error(plan.error);
      if(!plan.existing){
        if(JSON.stringify(PB.money.list())!==JSON.stringify(durable))throw Error("Unverified bus state. Reload before retrying.");
        PB.money.add({id:plan.id,kind:"sale",type:"sale",amount:plan.amount,label:"Marketplace payout",source:"selling",ref:plan.ref});
      }
      const verified=SELLING.payoutPlan(it,durableList(busKey));if(!verified.ok||!verified.existing)throw Error("Payout receipt not verified. Reload before retrying.");
      persistOrder(it,{busRecorded:true,payoutRef:verified.id,payoutAmount:verified.amount,payoutConfirmedAt:new Date().toISOString()});
      toast("Payout verified: "+money(verified.amount));
    }));
  }

  $("#s-fee-preset").addEventListener("change", (e) => { const raw = e.target.value; const p = raw === "" ? null : presets[Number(raw)]; const f = $("#s-form"); if (!p) { delete f.dataset.rule; updatePreview(); return; } f.feePct.value = p.pct; f.feeFixed.value = p.fixed; if (p.rule) f.dataset.rule = p.rule; else delete f.dataset.rule; updatePreview(); });
  ["price", "feePct", "feeFixed", "shipEst", "packaging"].forEach((k) => $("#s-form")[k].addEventListener("input", updatePreview));
  $("#s-form").addEventListener("submit", (e) => {
    e.preventDefault(); const f = e.target;
    const ruleKey = f.dataset.rule && SELLING.FEES[f.dataset.rule] ? f.dataset.rule : undefined;
    const feePct = SELLING.parseFeePct(f.feePct.value);
    if (!ruleKey && feePct === null) { toast("Enter a Fee % or pick a platform preset"); return; }
    S.add("items", { date: day(), title: f.title.value.trim(), batch: f.batch.value.trim(), price: +f.price.value || 0, feePct: feePct !== null ? feePct : SELLING.FEES[ruleKey].pct, feeFixed: +f.feeFixed.value || 0, feeRule: ruleKey, shipEst: +f.shipEst.value || 0, packaging: +f.packaging.value || 0, stage: "staged" });
    f.reset(); delete f.dataset.rule; updatePreview(); toast("Staged"); paint();
  });
  $("#s-sup-form").addEventListener("submit", (e) => {
    e.preventDefault(); const f = e.target;
    const qty = f.qty.valueAsNumber, min = f.min.valueAsNumber;
    if (!f.name.value.trim() || !Number.isInteger(qty) || qty < 0 || !Number.isInteger(min) || min < 1) return;
    S.add("supplies", { name: f.name.value.trim(), qty, min });
    f.reset(); toast("Supply added"); paint();
  });

  $("#export").onclick = () => download(`selling_${day()}.json`, S.dump());
  $("#import").onclick = async () => { const f = await pickFile(); if (!f) return; try { S.load(JSON.parse(await f.text())); toast("Imported"); paint(); } catch (e) { toast(e.message); } };

  /* for the painted packing room (room.js, 22 Dec 2026): the items, their next step and the listing text, through the same dialogs */
  const cleanTitle = (it) => String(it.title || "").split(" — ")[0].trim();
  const blockerOf = (it) => { const s = PIPE && it.batch ? PIPE.skus.find((x) => x.sku === it.batch) : null; return /\b(BLOCKED|PARKED)\b/.test(it.title || "") && s ? { state: s.state, text: s.blocker } : null; };
  const listedFor = (it) => it.stage === "listed" ? daysBetween(it.listedDate || it.date || (it.at || day()).slice(0, 10), day()) : null;
  window.AGORA = {
    items, paint, advance, recordPayout, cleanTitle, blockerOf, listedFor,
    copy(it) { if (blockerOf(it)) return false; $("#s-copy-box").value = buildFbCopy(cleanTitle(it), it.price); return true; },
    relist(it) { S.update("items", it.id, { listedDate: day() }); toast("Relist timer reset"); paint(); },
  };

  fillPresets();
  fetch("./data/fees-nov2026.json").then((r) => (r.ok ? r.json() : null)).then((j) => {
    if (!j || !j.fees) return;
    const loaded = [], eb = j.fees.ebay;
    if (eb && Array.isArray(eb.categories)) {
      const ord = (eb.per_order_fee && eb.per_order_fee.order_total_gt_10) || 0.4;
      for (const c of eb.categories.slice(0, 6)) { const m = String(c.rate || "").match(/([\d.]+)%/); if (m) loaded.push({ label: `eBay · ${c.cat.slice(0, 32)} (${m[1]}% + $${ord})`, pct: +m[1], fixed: ord }); }
    }
    presets = [...loaded, ...BASE_PRESETS.filter((b) => !b.label.startsWith("eBay Most"))]; fillPresets();
  }).catch(() => {});
  paint();

  /* 4-Platform Fee Comparator & USPS/UPS 166-Divisor Dimensional Weight Calculator */
  (function mountAgoraComparator() {
    const host = $("#app");
    if (!host || typeof host.appendChild !== "function" || $("#s-comp-v2")) return;
    const sec = h("section.glass", { id: "s-comp-v2", style: "margin-top:14px" });
    sec.innerHTML = `<h2>Fee comparison &amp; dimensional weight</h2>
      <p class="stat-s">Compare what you keep on each marketplace that ships, and check whether parcel box dimensions trigger USPS/UPS 166-divisor dimensional billing.</p>
      <div class="form" style="margin-top:8px">
        <label class="f">Ask Price<input id="sc-p" type="number" min="0" step="1" placeholder="$"></label>
        <label class="f">Ship Cost<input id="sc-sh" type="number" min="0" step="0.5" placeholder="$"></label>
        <label class="f">Box L×W×H (in)<input id="sc-dim" type="text" placeholder="L×W×H in"></label>
        <label class="f">Scale Wt (lb)<input id="sc-lb" type="number" min="0.25" step="0.25" placeholder="lb"></label>
      </div>
      <div id="sc-out" style="margin-top:10px"></div>`;
    host.appendChild(sec);
    function upd() {
      const pRaw = $("#sc-p").value.trim(), shRaw = $("#sc-sh").value.trim();
      const p = pRaw !== "" && Number.isFinite(+pRaw) && +pRaw > 0 ? +pRaw : null;
      const sh = shRaw !== "" && Number.isFinite(+shRaw) && +shRaw >= 0 ? +shRaw : 0;
      if (p == null) {
        $("#sc-out").innerHTML = `<p class="stat-s">Enter an ask price above to compare what you keep on each marketplace that ships (add box dimensions and scale weight to check dimensional billing).</p>`;
        return;
      }
      const dims = String($("#sc-dim").value || "").trim().split(/[x×* ]+/i).map(Number).filter((n) => Number.isFinite(n) && n > 0);
      const dimLb = dims.length === 3 ? Math.ceil((dims[0] * dims[1] * dims[2]) / 166) : null;
      const lbRaw = $("#sc-lb").value.trim();
      const actLb = lbRaw !== "" && Number.isFinite(+lbRaw) && +lbRaw > 0 ? +lbRaw : null;
      let wtLine = "";
      if (dimLb != null && actLb != null) {
        const billLb = Math.max(Math.ceil(actLb), dimLb);
        wtLine = `<div class="stat-s" style="margin-bottom:6px"><span class="pill${dimLb > Math.ceil(actLb) ? " soon" : ""}">Billable Wt: ${billLb} lb</span> (Scale ${actLb} lb vs Dim ${dimLb} lb)</div>`;
      } else if (dimLb != null) {
        wtLine = `<div class="stat-s" style="margin-bottom:6px"><span class="pill">Dim Wt: ${dimLb} lb</span> (enter scale weight to compare)</div>`;
      } else if (actLb != null) {
        wtLine = `<div class="stat-s" style="margin-bottom:6px"><span class="pill">Scale Wt: ${actLb} lb</span> (enter L×W×H to check dim weight)</div>`;
      }
      /* (22 Dec 2026) the rows come from the same published schedules as the rest of the page (SELLING.FEES), so Facebook, his
         channel, is in it; local pickup is gone because this pipeline ships only, and OfferUp no longer ships at all. */
      const rows = Object.entries(SELLING.FEES).filter(([k]) => k !== "offerup").map(([, r]) => { const fee = SELLING.feeFor(r, p); return [r.label, fee, SELLING.cents(p - fee - sh)]; }).sort((a, b) => b[2] - a[2]);
      $("#sc-out").innerHTML = wtLine +
        rows.map(([n, fee, net], i) => `<div class="kv"><span>${i === 0 ? "<b>" + n + " · keeps the most</b>" : n} · fee ${money(fee)}</span><b>${money(net)} net</b></div>`).join("");
    }
    ["sc-p", "sc-sh", "sc-dim", "sc-lb"].forEach((id) => $("#" + id).addEventListener("input", upd));
    upd();
  })();
})();
