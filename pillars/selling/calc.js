/* Selling math (Sebastian, 2026-11-09): pure net-proceeds calculations. No DOM, no storage.
   net = price - marketplace fee - shipping - packaging. The fee defaults to 10% in the UI and is
   always an editable assumption, never a hidden constant. window.SELLING = { net, summarize, FEES, feeFor }
   SEL-GEM-04 (Sebastian, 2026-11-17, from Gemini's verified Nov 2026 fee drop
   selling_gemini_fees_20261116-2040.json + spec §E formulas): the FEES table carries each
   marketplace's published schedule as a rule — pct, per-order fixed fee (tiered on eBay),
   minimum fee (FB/OfferUp), Poshmark's under-$15 flat, and eBay's $7,500 cap with the
   reduced above-cap rate. Rules stay editable in the UI: a preset fills the form's fee
   fields, it never hides them (§H). */
(function () {
  "use strict";
  const cents = (n) => Math.round(n * 100) / 100;
  const FEES = {
    ebay: { label: "eBay — most categories", pct: 13.6, fixedTiers: [[10, 0.3], [Infinity, 0.4]], capUsd: 7500, aboveCapPct: 2.35, url: "https://www.ebay.com/help/selling/fees-credits-invoices/selling-fees?id=4822", asOf: "2026-11-16" },
    mercari: { label: "Mercari", pct: 10, fixed: 0, url: "https://www.mercari.com/us/help_center/topics/fees/", asOf: "2026-11-16", note: "10% of item price + buyer-paid shipping" },
    facebook: { label: "Facebook Marketplace (shipped)", pct: 10, fixed: 0, minFee: 0.8, url: "https://www.facebook.com/help/2309549845749429", asOf: "2026-11-16" },
    offerup: { label: "OfferUp (shipped — program retired fall 2025)", pct: 12.9, fixed: 0, minFee: 1.99, url: "https://help.offerup.com/hc/en-us/articles/360053959551", asOf: "2026-11-16", note: "RETIRED: OfferUp ended shipped sales in fall 2025 (new listings 2025-09-23, existing 2025-10-21) and is local-only now; this schedule survives only in leftover policy text — kept for historical sales, do not plan new listings on it. Flagged by second-read SEL-MUS-02." },
    poshmark: { label: "Poshmark", pct: 20, fixed: 0, under15Flat: 2.95, url: "https://poshmark.com/terms#fees", asOf: "2026-11-16" },
    swappa: { label: "Swappa", pct: 6.49, fixed: 0.49, url: "https://swappa.com/fees", asOf: "2026-11-16", note: "Swappa sale fee + PayPal goods-and-services fee, combined seller cost" },
  };
  function feeFor(rule, price) {
    const p = Number(price);
    if (!rule || !Number.isFinite(p) || p <= 0) return 0;
    if (rule.under15Flat != null && p < 15) return cents(rule.under15Flat);
    let fee = rule.capUsd != null && p > rule.capUsd
      ? rule.capUsd * rule.pct / 100 + (p - rule.capUsd) * (rule.aboveCapPct != null ? rule.aboveCapPct : rule.pct) / 100
      : p * (rule.pct || 0) / 100;
    if (rule.fixedTiers) { for (const [upTo, amt] of rule.fixedTiers) { if (p <= upTo) { fee += amt; break; } } }
    else fee += rule.fixed || 0;
    if (rule.minFee != null) fee = Math.max(rule.minFee, fee);
    return cents(fee);
  }
  function parseFeePct(v) {
    if (v === "" || v == null) return null;
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : null;
  }
  function net(o) {
    if (!o) return { fee: null, net: null };
    const explicitFee = parseFeePct(o.fee);
    const pct = explicitFee != null || o.rule || (o.feeRule && FEES[o.feeRule]) ? null : parseFeePct(o.feePct);
    const fee = explicitFee != null ? explicitFee
      : o.rule ? feeFor(o.rule, o.price || 0)
      : o.feeRule && FEES[o.feeRule] ? feeFor(FEES[o.feeRule], o.price || 0)
      : pct != null ? cents((o.price || 0) * pct / 100)
      : null;
    return { fee, net: fee != null ? cents((o.price || 0) - fee - (o.shipping || 0) - (o.packaging || 0)) : null };
  }
  /* What the ledger predicts an item will net (22 Dec 2026). One formula for every panel: the totals, the pipeline list, the batches
     and the drift audit each had their own, so the totals ignored a per-order fee the list subtracted, and the batches subtracted a
     preset's fee twice (once inside the rule, once as the per-order fee it filled in). A platform rule already holds its per-order
     fee; a custom percentage adds the per-order fee typed beside it. */
  function predicted(it) {
    if (!it) return null;
    const rule = it.feeRule && FEES[it.feeRule] ? it.feeRule : undefined;
    const r = net({ price: it.price, feePct: it.feePct, feeRule: rule, shipping: it.shipEst, packaging: it.packaging }).net;
    return r == null ? null : rule ? r : cents(r - (+it.feeFixed || 0));
  }
  /* What it actually netted, once sold and the real costs are in */
  function actual(it) {
    if (!it || it.soldPrice == null) return null;
    return net({ price: it.soldPrice, fee: it.feeActual, shipping: it.shipActual, packaging: it.packagingActual ?? it.packaging }).net;
  }
  const STAGES = ["staged", "listed", "sold", "shipped", "closed"];
  function summarize(items) {
    const out = { counts: {}, predictedNet: 0, realizedNet: 0 };
    for (const s of STAGES) out.counts[s] = 0;
    for (const it of items) {
      out.counts[it.stage] = (out.counts[it.stage] || 0) + 1;
      if (it.stage === "listed" || it.stage === "sold") {
        const n = predicted(it);
        if (n != null) out.predictedNet = cents(out.predictedNet + n);
      }
      if (it.stage === "shipped" || it.stage === "closed") {
        const n = net({ price: it.soldPrice != null ? it.soldPrice : it.price, fee: it.feeActual, shipping: it.shipActual, packaging: it.packagingActual ?? it.packaging }).net;
        if (n != null) out.realizedNet = cents(out.realizedNet + n);
      }
    }
    return out;
  }
function minor(v){if(typeof v!=="number"&&typeof v!=="string")return null;const s=String(v).trim();if(!/^\d{1,8}(?:\.\d{1,2})?$/.test(s))return null;const [a,b=""]=s.split(".");return +a*100+ +(b+"00").slice(0,2);}
function validDate(s){if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+"T12:00:00Z");return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s;}
function nextStage(s){return ({staged:"listed",listed:"sold",sold:"shipped",shipped:"closed"})[s]||null;}
function orderTransition(item,action,fields,today){
 const fail=error=>({ok:false,error});
 if(!item||typeof item.id!=="string"||!item.id||!validDate(today)||nextStage(item.stage)!==action)return fail("This transition is no longer available.");
 const f=fields&&typeof fields==="object"?fields:{};
 let patch={stage:action};
 if(action==="listed")patch.listedDate=today;
 if(action==="sold"){const price=minor(f.price);if(price===null||!validDate(f.saleDate)||f.saleDate>today||!validDate(f.shipBy)||f.shipBy<f.saleDate)return fail("Enter actual sale price, sale date and valid ship-by date.");patch={...patch,soldPrice:price/100,saleDate:f.saleDate,shipBy:f.shipBy,orderId:"order:"+item.id,orderVersion:1};}
 if(action==="shipped"){const fee=minor(f.fee),shipping=minor(f.shipping),pack=minor(f.packaging);if(fee===null||shipping===null||pack===null||!validDate(f.shipDate)||f.shipDate>today||(item.saleDate&&f.shipDate<item.saleDate)||minor(item.soldPrice)===null)return fail("Enter actual costs and a valid shipment date. Unknown costs cannot be treated as zero.");const tracking=String(f.tracking||"").trim();if(tracking.length>100)return fail("Tracking locator must be at most 100 characters.");patch={...patch,feeActual:fee/100,shipActual:shipping/100,packagingActual:pack/100,shipDate:f.shipDate,tracking};}
 if(action==="closed"&&!item.busRecorded)return fail("Confirm the payout first; closing does not create a payment.");
 const history=Array.isArray(item.orderHistory)?item.orderHistory:[];
 return {ok:true,patch:{...patch,orderHistory:[...history,{from:item.stage,to:action,date:today,revision:history.length+1}]}};
}
function payoutPlan(item,bus){
 const fail=error=>({ok:false,error});
 if(!item||!["shipped","closed"].includes(item.stage))return fail("Shipment must be recorded first.");
 if(item.busRecorded)return {ok:false,error:"Payout already recorded."};
 if(item.orderVersion!==1||item.orderId!=="order:"+item.id)return fail("Legacy order: reconcile its earlier payout in the owning ledger before any new posting.");
 const nums=[item.soldPrice,item.feeActual,item.shipActual,item.packagingActual].map(minor);
 if(nums.some(v=>v===null))return fail("Actual proceeds and costs are incomplete.");
 const amount=(nums[0]-nums[1]-nums[2]-nums[3])/100;
 const ref=item.orderId,id="selling-payout:"+ref;
 if(!Array.isArray(bus))return fail("Payout ledger is unavailable.");
 const matches=bus.filter(x=>x&&((x.source==="selling"&&x.ref===ref)||x.id===id));
 if(matches.length>1||matches.some(x=>x.id!==id||x.source!=="selling"||x.ref!==ref||x.kind!=="sale"||x.amount!==amount))return fail("Existing receipt conflicts; no additional payout was posted.");
 return {ok:true,amount,ref,id,existing:matches.length===1};
}
  const SELLING = { net, predicted, actual, summarize, STAGES, cents, FEES, feeFor, parseFeePct, minor, validDate, nextStage, orderTransition, payoutPlan };
  if (typeof window !== "undefined") window.SELLING = SELLING;
  if (typeof globalThis !== "undefined") globalThis.SELLING = SELLING;
})();
