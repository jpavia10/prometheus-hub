/* Apollo data lookup v2 (2026-11-13): USDA foods with portion gram scaling -> carries kcal & protein directly
   into today's Apollo day log; MET exercises scaled to latest logged weight in lb -> kg; plus 40-biomarker reference panel. */
(function () {
  "use strict";
  const { $, num, day, toast, store } = PK;
  const S = store("apollo");
  const root = document.getElementById("apollo-data"); if (!root) return;
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function latestWeightKg() {
    const days = S.get("days", {});
    for (const d of Object.keys(days).sort().reverse()) {
      const w = Number(days[d] && days[d].weight);
      if (w > 40) return { lb: w, kg: +(w / 2.20462).toFixed(1), from: d };
    }
    return { lb: null, kg: null, from: null };   // no weight logged: the calories wait for one, nothing is assumed (22 Dec 2026)
  }

  const wInfo = latestWeightKg();
  const FOODS = window.APOLLO_FOODS || [], EXERCISES = window.APOLLO_EXERCISES || [];
  const exGroupOf = (e) => (e.muscles && e.muscles.length ? e.muscles[0] : "Compendium activity");
  const groupCounts = new Map();
  for (const e of EXERCISES) groupCounts.set(exGroupOf(e), (groupCounts.get(exGroupOf(e)) || 0) + 1);
  const withMuscles = EXERCISES.filter((e) => e.muscles && e.muscles.length).length;
  const topGroups = [...groupCounts.entries()].filter(([g]) => g !== "Compendium activity").sort((a, b) => b[1] - a[1]).slice(0, 6);
  root.innerHTML = `<div class="glass lit ap-plate"><div class="ap-plate-h">What you can look up</div>
    <div class="ap-cells">
      <div class="ap-cell"><div class="ap-v">${FOODS.length}</div><div class="ap-k">USDA Foods</div><div class="ap-s">per 100 g · kcal &amp; macros</div></div>
      <div class="ap-cell"><div class="ap-v">${EXERCISES.length}</div><div class="ap-k">Activities</div><div class="ap-s">Compendium MET · ${withMuscles} with muscle data</div></div>
      <div class="ap-cell"><div class="ap-v" id="ap-bio-n">—</div><div class="ap-k">Biomarkers</div><div class="ap-s">clinical vs longevity range</div></div>
    </div>
    <div class="ap-comp"><b>Movement groups</b>${topGroups.map(([g, n]) => `${esc(g)} ${n}`).join(" · ")}</div></div>
  <div class="glass"><h2>Look up a food</h2><p class="stat-s">${FOODS.length} foods from the USDA, per portion you choose.</p>
    <form class="form"><label class="f wide">Search foods<input id="fd-q" type="search" placeholder="chicken breast, oats, salmon…"></label>
    <label class="f">Portion (g)<input id="fd-g" type="number" value="100" min="5" max="2000" step="5"></label></form>
    <div id="fd-list"></div>
    <h3 style="margin-top:16px">Meal builder</h3><div id="fd-meal" class="stat-s">Tap a food to add your chosen portion.</div>
    <div class="row-actions" style="margin-top:8px"><button class="btn small" id="fd-save" type="button">Confirm actual meal</button><button class="btn quiet small" id="fd-clear" type="button">Clear</button></div>
    <details class="a-fold a-fold-in" style="margin-top:12px"><summary>Add a food by hand</summary><div class="form" style="margin-top:8px"><label class="f">Actual meal date<input id="fd-date" type="date"></label><label class="f wide">Food or recipe name<input id="fd-manual-name" maxlength="500"></label><label class="f">Actual amount<input id="fd-manual-amount" type="number" min="0.000001" step="any"></label><label class="f">Unit<input id="fd-manual-unit" maxlength="60" placeholder="g, serving, cup…"></label><label class="f">Calories (optional)<input id="fd-manual-kcal" type="number" min="0" step="any"></label><label class="f">Protein g (optional)<input id="fd-manual-p" type="number" min="0" step="any"></label><label class="f wide">Source / label<input id="fd-manual-source" maxlength="500" placeholder="What you saw, the label, a recipe…"></label><label class="f wide">Recipe reference (optional draft reference only)<input id="fd-manual-ref" maxlength="300"></label></div><div class="row-actions"><button class="btn quiet" id="fd-manual-add" type="button">Add portion to draft</button></div><p class="note">Draft items do not count as eaten. Confirm only the portions actually consumed. Meal totals remain separate from existing manually maintained daily summaries; nothing is automatically added twice.</p></details><div id="fd-saved" role="status" class="stat-s" style="margin-top:8px"></div><div id="fd-history" aria-label="Recorded meals"></div></div>
  <details class="glass a-fold" style="margin-top:14px"><summary>Look up an exercise</summary><p class="stat-s">${EXERCISES.length} activities and what each burns at your weight.</p>
    <div class="ex-chips" id="ex-chips"></div>
    <form class="form"><label class="f wide">Search activities<input id="ex-q" type="search" placeholder="walking, rowing, cycling…"></label>
    <label class="f">Weight (kg) ${wInfo.from ? `· from your ${wInfo.lb} lb on ${wInfo.from}` : "· type yours"}<input id="ex-kg" type="number" ${wInfo.kg ? `value="${wInfo.kg}"` : ""} min="30" max="300" step="0.5" placeholder="kg"></label>
    <label class="f">Minutes<input id="ex-min" type="number" value="30" min="1" max="600"></label></form>
    <div id="ex-list"></div>
    <div id="ex-count" class="stat-s" style="margin-top:8px"></div>
    <p class="note">Energy is MET × 3.5 × kg ÷ 200 per minute. Tap "+ 30m" on any exercise to add its minutes to today's training.</p></details>`;

  let meal=[],busy=false,draftId=null,held=false;
  const Journal=window.ApolloMealJournal,writer=Journal.writer(localStorage,navigator.locks);
  $("#fd-date").value=day();
  const fmt=v=>v===null||!Number.isFinite(v)?"Unknown":num(v,1);
  const uid=()=>typeof crypto.randomUUID==="function"?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");
  function paintMeal(){
    const t=Journal.totals(meal);
    $("#fd-meal").innerHTML=meal.length?meal.map((f,i)=>`<div class="fd-meal-row"><span>${esc(f.name)} <small class="meta">(${f.amount} ${esc(f.unit)})</small></span><span>${fmt(f.nutrition.kcal)} kcal <button class="btn quiet small" data-rm="${i}" type="button">Remove</button></span></div>`).join("")+`<p class="note">Draft · calories ${fmt(t.kcal)} kcal · protein ${fmt(t.p)} g. Not yet recorded as eaten.</p>`:"No meal draft.";
    $("#fd-meal").querySelectorAll("[data-rm]").forEach(b=>b.onclick=()=>{if(busy)return;meal.splice(+b.dataset.rm,1);draftId=null;paintMeal();});
    const state=writer.read(),d=$("#fd-date").value;
    if(!state.ok){$("#fd-history").replaceChildren();$("#fd-saved").textContent=state.error;$("#fd-save").disabled=true;return;}
    const history=$("#fd-history");history.replaceChildren();
    for(const row of state.rows.filter(r=>r.date===d&&!["planned","draft"].includes(r.kind)&&!r.archived)){
      const card=document.createElement("article");card.className="fd-row";const body=document.createElement("div");body.className="fd-main";const title=document.createElement("strong");title.textContent=row.kind==="actual"&&row.daySync==="not-added"?"Confirmed actual meal":"Legacy meal · historical record";body.append(title);
      const total=document.createElement("p");total.textContent="Calories "+fmt(row.totals?.kcal)+" kcal · protein "+fmt(row.totals?.p)+" g";body.append(total);
      if(Array.isArray(row.actualItems))for(const item of row.actualItems){const p=document.createElement("p");p.textContent=String(item.name||"Unnamed")+" · "+String(item.amount??"unknown")+" "+String(item.unit||"unknown")+" · "+String(item.source?.label||"source not recorded")+(item.source?.ref?" · "+item.source.ref:"");body.append(p);}
      else if(Array.isArray(row.items))for(const item of row.items){const p=document.createElement("p");p.textContent=typeof item==="string"?item:"Legacy item details unavailable";body.append(p);}
      card.append(body);history.append(card);
    }
    const v=Journal.summary(state.rows,d);
    $("#fd-saved").textContent=v.confirmed+" confirmed meals · "+v.legacy+" legacy meal records (not combined with daily log) · recorded kcal "+fmt(v.totals.kcal.known)+" · "+v.totals.kcal.unknown+" confirmed meal(s) with unknown calories";
    $("#fd-save").disabled=busy||held||!navigator.locks||!meal.length;
  }
  function addDraft(i){if(busy||held)return;if(meal.length>=100){toast("Draft limit reached");return;}meal.push(i);draftId=null;paintMeal();}
  $("#fd-date").onchange=()=>{if(!busy)draftId=null;paintMeal();};
  $("#fd-manual-add").onclick=()=>{
    if(busy||held)return;
    const val=id=>$("#fd-manual-"+id).value.trim(),amount=Number(val("amount")),ref=val("ref");
    const nutrient=id=>val(id)===""?null:Number(val(id));
    const kcal=nutrient("kcal"),p=nutrient("p");
    if(!val("name")||!val("unit")||!val("source")||!Number.isFinite(amount)||amount<=0||[kcal,p].some(v=>v!==null&&(!Number.isFinite(v)||v<0))){toast("Enter actual portion, unit and source; nutrition may be blank.");return;}
    addDraft({name:val("name"),amount,unit:val("unit"),source:{kind:ref?"recipe-draft":"manual",label:val("source"),ref:ref||null},nutrition:{kcal,p,c:null,f:null,fib:null}});
    for(const id of ["name","amount","unit","source","ref","kcal","p"])$("#fd-manual-"+id).value="";
  };

  function paintFoods() {
    const q = ($("#fd-q").value || "").toLowerCase();
    const raw=Number($("#fd-g").value),g=Number.isFinite(raw)&&raw>0?raw:0,k=g/100;
    const rows = (window.APOLLO_FOODS || []).filter((f) => !q || f.n.toLowerCase().includes(q)).slice(0, q ? 12 : 5);   // a short list until you search
    $("#fd-list").innerHTML = rows.map((f) => {
      const pk = f.p * k * 4, ck = f.c * k * 4, fk = f.f * k * 9, tot = pk + ck + fk;
      const seg = (v) => (tot > 0 ? Math.max(0, (v / tot) * 100).toFixed(1) : 0);
      return `<div class="fd-row"><div class="fd-main"><div class="fd-name">${esc(f.n)}<span class="fd-portion">${g} g</span></div>`
        + `<div class="fd-bar" role="img" aria-label="Energy share by macro"><i class="fd-bp" style="width:${seg(pk)}%"></i><i class="fd-bc" style="width:${seg(ck)}%"></i><i class="fd-bf" style="width:${seg(fk)}%"></i></div>`
        + `<div class="fd-macros"><b class="fd-mp">P</b> ${num(f.p * k, 1)} g · <b class="fd-mc">C</b> ${num(f.c * k, 1)} g · <b class="fd-mf">F</b> ${num(f.f * k, 1)} g · Fiber ${num((f.fib || 0) * k, 1)} g</div></div>`
        + `<div class="fd-side"><div class="fd-kcal">${Math.round(f.kcal * k)}<small>kcal</small></div><button class="btn quiet small" data-add="${esc(f.n)}" type="button">+ ${g}g</button></div></div>`;
    }).join("")
      || `<p class="empty">No matches.</p>`;
    $("#fd-list").querySelectorAll("[data-add]").forEach((b) => (b.onclick = () => {
      const f = (window.APOLLO_FOODS || []).find((x) => x.n === b.dataset.add);
      if (!f) return;
      if(g<=0||g>2000){toast("Enter a valid portion in grams.");return;}
      const scale=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0?v*k:null;
      addDraft({name:f.n,amount:g,unit:"g",source:{kind:"reference-food",label:f.fdc?"USDA FDC "+f.fdc:"Bundled reference; exact FDC match unavailable",ref:null},nutrition:{kcal:scale(f.kcal),p:scale(f.p),c:scale(f.c),f:scale(f.f),fib:scale(f.fib)}});
    }));
  }

  let exGroup = "All";
  function paintChips() {
    const major = [...groupCounts.entries()].filter(([g, n]) => g === "Compendium activity" || n >= 3).sort((a, b) => b[1] - a[1]).map(([g]) => g);
    const groups = ["All", ...major];
    $("#ex-chips").innerHTML = groups.map((g) => `<button class="ex-chip${g === exGroup ? " on" : ""}" data-grp="${esc(g)}" type="button">${esc(g)}<span class="n">${g === "All" ? EXERCISES.length : groupCounts.get(g)}</span></button>`).join("");
    $("#ex-chips").querySelectorAll("[data-grp]").forEach((b) => (b.onclick = () => { exGroup = b.dataset.grp; paintChips(); paintEx(); }));
  }

  function paintEx() {
    const q = ($("#ex-q").value || "").toLowerCase(), kg = +$("#ex-kg").value || null, min = +$("#ex-min").value || 30;
    const matched = (window.APOLLO_EXERCISES || []).filter((e) => (exGroup === "All" || exGroupOf(e) === exGroup) && (!q || e.n.toLowerCase().includes(q)));
    const rows = matched.slice(0, 12);
    $("#ex-list").innerHTML = rows.length ? `<div class="ex-grid">${rows.map((e) => {
      const kcal = kg ? Math.round(e.met * 3.5 * kg / 200 * min) : null;
      return `<article class="ex-card"><div class="ex-top"><span class="ex-group">${esc(exGroupOf(e))}</span><span class="ex-met">MET ${e.met}</span></div>`
        + `<div class="ex-name">${esc(e.n)}</div>`
        + (e.muscles && e.muscles.length ? `<div class="ex-muscles">${esc(e.muscles.join(" · "))}</div>` : "")
        + (e.equipment ? `<div class="ex-eq">${esc(e.equipment)}</div>` : "")
        + `<div class="ex-foot"><span class="ex-kcal">${kcal == null ? "—" : "~" + kcal}<small>${kcal == null ? "kcal: add your weight" : "kcal / " + min + "m"}</small></span><button class="btn quiet small" data-ex="${esc(e.n)}" data-kcal="${kcal == null ? "" : kcal}" type="button">+ ${min}m</button></div></article>`;
    }).join("")}</div>` : `<p class="empty">No matches.</p>`;
    $("#ex-count").textContent = `Showing ${rows.length} of ${matched.length}${exGroup === "All" ? "" : ` in ${exGroup}`} · ${EXERCISES.length} activities in the corpus`;
    $("#ex-list").querySelectorAll("[data-ex]").forEach((b) => (b.onclick = () => {
      const today = day(), days = S.get("days", {}), was = days[today] ? { ...days[today] } : null, cur = { ...(was || {}) };
      cur.train = Math.round((+cur.train || 0) + min);
      cur.what = [cur.what, `${b.dataset.ex} (${min}m${b.dataset.kcal ? ` ~${b.dataset.kcal} kcal` : ""})`].filter(Boolean).join(" · ").slice(0, 160);
      days[today] = cur; S.set("days", days); window.dispatchEvent(new CustomEvent("pk:store", { detail: { pillar: "apollo", k: "days" } }));
      /* Undo puts back exactly the day it changed (22 Dec 2026) */
      toast(`Added ${min} min training to today`, 8000, () => { const d = S.get("days", {}); if (was) d[today] = was; else delete d[today]; S.set("days", d); window.dispatchEvent(new CustomEvent("pk:store", { detail: { pillar: "apollo", k: "days" } })); toast("Put back"); });
    }));
  }

  $("#fd-q").addEventListener("input", paintFoods);
  $("#fd-g").addEventListener("input", paintFoods);
  $("#ex-q").addEventListener("input", paintEx); $("#ex-kg").addEventListener("input", paintEx); $("#ex-min").addEventListener("input", paintEx);
  $("#fd-clear").onclick=()=>{if(busy)return;meal=[];draftId=null;paintMeal();};
  $("#fd-save").onclick=async()=>{
    if(busy||held||!meal.length)return;
    if(!confirm("Record these actual consumed portions on the selected date?"))return;
    busy=true;$("#fd-date").disabled=true;paintMeal();
    const snapshot=writer.read(),cmd={id:draftId||(draftId=uid()),date:$("#fd-date").value,confirmedActual:true,items:meal.slice()};
    try{const r=await writer.save(snapshot,cmd);if(!r.ok){if(r.code==="uncertain")held=true;toast(r.error);return;}meal=[];draftId=null;toast("Actual meal recorded. Existing daily summary unchanged.");}
    catch(e){toast(e.message);}
    finally{busy=false;$("#fd-date").disabled=false;paintMeal();}
  };
  window.addEventListener("storage",e=>{if(e.key===Journal.KEY||e.key===null)paintMeal();});

  /* 40-Biomarker Longevity & Clinical Reference (APO-GEM-02) */
  const BIO = [
    ["ApoB", "Lipids", "< 90 mg/dL", "40–70 mg/dL"], ["Lp(a)", "Lipids", "< 30 mg/dL", "< 20 mg/dL"], ["LDL-C", "Lipids", "< 100 mg/dL", "50–80 mg/dL"], ["HDL-C", "Lipids", "> 40 mg/dL", "55–80 mg/dL"], ["Triglycerides", "Lipids", "< 150 mg/dL", "45–80 mg/dL"], ["non-HDL-C", "Lipids", "< 130 mg/dL", "< 90 mg/dL"], ["TG/HDL Ratio", "Lipids", "< 3.0", "< 1.5"],
    ["Fasting Glucose", "Metabolic", "65–99 mg/dL", "72–88 mg/dL"], ["HbA1c", "Metabolic", "< 5.7 %", "4.8–5.3 %"], ["Fasting Insulin", "Metabolic", "2.6–24.9 uIU/mL", "2.0–6.0 uIU/mL"], ["HOMA-IR", "Metabolic", "< 2.5", "< 1.2"], ["Uric Acid", "Metabolic", "3.5–7.2 mg/dL", "4.0–5.8 mg/dL"],
    ["hs-CRP", "Inflammation", "< 3.0 mg/L", "< 0.6 mg/L"], ["Homocysteine", "Inflammation", "< 15 umol/L", "5–8 umol/L"], ["ESR", "Inflammation", "0–15 mm/hr", "0–8 mm/hr"],
    ["Ferritin", "Iron & Blood", "30–400 ng/mL", "60–150 ng/mL"], ["Serum Iron", "Iron & Blood", "50–175 ug/dL", "80–140 ug/dL"], ["TIBC", "Iron & Blood", "250–450 ug/dL", "260–360 ug/dL"], ["Transferrin Sat", "Iron & Blood", "15–55 %", "25–42 %"], ["Hemoglobin", "Iron & Blood", "13.5–17.5 g/dL", "14.5–16.5 g/dL"], ["Hematocrit", "Iron & Blood", "38.8–50.0 %", "42–48 %"], ["WBC", "Iron & Blood", "3.8–10.8 K/uL", "4.5–7.0 K/uL"], ["Platelets", "Iron & Blood", "140–400 K/uL", "180–300 K/uL"], ["RDW", "Iron & Blood", "11.5–15.4 %", "11.5–13.0 %"],
    ["ALT", "Liver & Kidney", "7–55 U/L", "12–25 U/L"], ["AST", "Liver & Kidney", "8–48 U/L", "14–28 U/L"], ["GGT", "Liver & Kidney", "0–65 U/L", "10–24 U/L"], ["Bilirubin Total", "Liver & Kidney", "0.2–1.2 mg/dL", "0.4–1.0 mg/dL"], ["Creatinine", "Liver & Kidney", "0.7–1.3 mg/dL", "0.8–1.15 mg/dL"], ["eGFR", "Liver & Kidney", "> 60 mL/min", "> 90 mL/min"], ["Cystatin C", "Liver & Kidney", "0.5–1.0 mg/L", "0.6–0.85 mg/L"],
    ["TSH", "Thyroid", "0.45–4.5 mIU/L", "0.8–2.2 mIU/L"], ["Free T4", "Thyroid", "0.82–1.77 ng/dL", "1.1–1.5 ng/dL"], ["Free T3", "Thyroid", "2.0–4.4 pg/mL", "2.9–3.9 pg/mL"],
    ["Total Testosterone", "Hormones", "264–916 ng/dL", "500–850 ng/dL"], ["Free Testosterone", "Hormones", "8.7–25.1 pg/mL", "14–24 pg/mL"], ["SHBG", "Hormones", "16.5–55.9 nmol/L", "25–45 nmol/L"], ["AM Cortisol", "Hormones", "6.2–19.4 ug/dL", "10–16 ug/dL"],
    ["25-OH Vitamin D", "Micronutrients", "30–100 ng/mL", "45–70 ng/mL"], ["RBC Magnesium", "Micronutrients", "4.2–6.8 mg/dL", "5.4–6.5 mg/dL"]
  ];
  const bioBox = document.getElementById("apollo-biomarkers");
  if (bioBox) {
    bioBox.innerHTML = `<p class="stat-s">Each marker's usual lab range and a narrower target range; type your own result beside it and it stays here.</p>
      <form class="form"><label class="f wide">Find a marker<input id="bio-q" type="search" placeholder="ApoB, ferritin, thyroid, testosterone…"></label></form>
      <div class="scroll-x"><table class="t"><thead><tr><th>Marker</th><th>Panel</th><th>Clinical</th><th>Optimal</th><th>Your latest</th></tr></thead><tbody id="bio-rows"></tbody></table></div>`;
    const plateN = document.getElementById("ap-bio-n"); if (plateN) plateN.textContent = BIO.length;
    const paintBio = () => {
      const q = ($("#bio-q").value || "").toLowerCase(), vals = S.get("labs", {});
      const rows = BIO.filter((b) => !q || b[0].toLowerCase().includes(q) || b[1].toLowerCase().includes(q));
      let lastPanel = null;
      $("#bio-rows").innerHTML = rows.map(([m, p, c, o]) => {
        const gh = p !== lastPanel ? `<tr class="bio-gh"><td colspan="5">${p}</td></tr>` : "";
        lastPanel = p;
        return gh + `<tr><td><b>${m}</b></td><td>${p}</td><td>${c}</td><td><b>${o}</b></td><td><input class="bio-in" data-bio="${m}" value="${esc(vals[m] || "")}" placeholder="—" style="max-width:90px"></td></tr>`;
      }).join("");
      $("#bio-rows").querySelectorAll(".bio-in").forEach((inp) => inp.addEventListener("change", () => {
        const cur = S.get("labs", {}); if (inp.value.trim()) cur[inp.dataset.bio] = inp.value.trim(); else delete cur[inp.dataset.bio]; S.set("labs", cur); toast("Saved your " + inp.dataset.bio);
      }));
    };
    $("#bio-q").addEventListener("input", paintBio);
    paintBio();
  }

  paintChips(); paintFoods(); paintEx(); paintMeal();
})();
