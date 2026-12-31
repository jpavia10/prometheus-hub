/* Agora's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is the packing room at night: the desk under its lamp, the
   scale, a row of boxes on the floor, the van waiting at the open door. Every open item in the pipeline wears a shipping label on one
   of the painted boxes, its stage stamped on it: to list, listed (with the days it has been up), sold (with the ship-by date), on hold
   when the draft says it is blocked. Tap a box and the lamp swings onto it and the card under the painting gives its next step. The van's
   lights come on when something has shipped and its payout is still to confirm. Tap the scale for the fee and weight check, the desk to
   stage a new item. Reads the items through window.AGORA; every change goes through the page's own dialogs. */
(function () {
  "use strict";
  const PK = window.PK, A = window.AGORA, SEL = window.SELLING; if (!PK || !PK.place || !A || !SEL) return;
  const W = 1080, HT = 1935, SERIF = 'Georgia, "Iowan Old Style", "Noto Serif", serif', SANS = "system-ui, -apple-system, Segoe UI, sans-serif";
  const uv = (x, y) => [x / W, y / HT], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const money = (n) => "$" + (Math.round(n * 100) / 100).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const reveal = (sel) => { const el = document.querySelector(sel); if (!el) return; if (PK.reveal) PK.reveal(el); else el.scrollIntoView({ block: "start" }); };
  const nice = (d) => { if (!d) return ""; const x = new Date(d + "T12:00:00"); return isNaN(x) ? d : x.toLocaleDateString("en-US", { month: "short", day: "numeric" }); };

  /* ---------- the painted boxes (front faces, painting px, traced 22 Dec 2026 on world_selling.webp), the desk, scale, lamp, van ---------- */
  const R = (x0, y0, x1, y1) => [uv(x0, y0), uv(x1, y0), uv(x1, y1), uv(x0, y1)];
  const BOXES = [
    { id: "desk", face: R(335, 875, 440, 915), small: true },
    { id: "b3", face: R(468, 996, 575, 1124) },
    { id: "b4", face: R(594, 962, 700, 1085) },
    { id: "b2", face: R(386, 1038, 490, 1150) },
    { id: "b1", face: R(355, 1057, 440, 1192) },
    { id: "right", face: R(936, 1053, 1010, 1175) },
    { id: "top", face: R(626, 922, 709, 961), small: true },
  ];
  const LAMP = uv(340, 742), SCALE = R(410, 775, 470, 900), DESK = R(0, 860, 590, 960);
  const VAN = R(780, 710, 1070, 980), VLIGHTS = [uv(785, 866), uv(785, 891), uv(995, 870), uv(995, 896)];
  const scr = (S, Q) => Q.map((p) => S.at(p[0], p[1]));
  const inside = (x, y, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const a = Q[i], b = Q[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const grow = (Q, k) => { const cx = (Q[0][0] + Q[2][0]) / 2, cy = (Q[0][1] + Q[2][1]) / 2; return Q.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]); };

  /* ---------- the items, in the order they need you ---------- */
  const ORDER = { sold: 0, shipped: 1, listed: 2, staged: 3 };
  function open() {
    return A.items().filter((it) => it.stage !== "closed" && !(it.stage === "shipped" && it.busRecorded))
      .sort((a, b) => (ORDER[a.stage] ?? 9) - (ORDER[b.stage] ?? 9) || String(a.shipBy || "").localeCompare(String(b.shipBy || "")) || (A.blockerOf(a) ? 1 : 0) - (A.blockerOf(b) ? 1 : 0));
  }
  const onFloor = () => open().filter((it) => it.stage !== "shipped");
  const inVan = () => open().filter((it) => it.stage === "shipped");
  function stamp(it) {
    const b = A.blockerOf(it);
    if (it.stage === "sold") return { word: it.shipBy ? "Ship by " + nice(it.shipBy) : "Sold", tone: "gold" };
    if (it.stage === "shipped") return { word: "Shipped · payout to come", tone: "teal" };
    if (it.stage === "listed") { const d = A.listedFor(it); return { word: d >= 7 ? `Listed ${d} days` : d === 0 ? "Listed today" : `Listed ${d} day${d === 1 ? "" : "s"}`, tone: d >= 7 ? "amber" : "teal" }; }
    if (b) return { word: b.state === "parked" ? "Parked" : "On hold", tone: "red" };
    return { word: "To list", tone: "kraft" };
  }
  const TONE = { gold: [244, 212, 148], amber: [255, 176, 72], teal: [110, 240, 230], red: [242, 140, 120], kraft: [222, 196, 150] };
  const BAY_MOTES = Array.from({ length: 18 }, (_, i) => ({ u: 0.12 + ((i * 0.21) % 0.78), v: 0.28 + ((i * 0.17) % 0.34), r: 1.1 + (i % 3) * 0.65, sp: 0.007 + (i % 5) * 0.0024, ph: i * 1.35, warm: i < 9 }));

  let sel = null, PL = null, swing = 1, lampTo = LAMP;
  const slotOf = (id) => { const i = onFloor().findIndex((x) => x.id === id); return i >= 0 && i < BOXES.length ? BOXES[i] : null; };
  function choose(id, S) { if (last && last.id !== id) last = null; if (sel !== id && !stepEl.hidden) closeStep(); sel = id; swing = 0; const b = slotOf(id); if (b) { const f = b.face; lampTo = uv(((f[0][0] + f[2][0]) / 2) * W, ((f[0][1] + f[2][1]) / 2) * HT); } if (PL) PL.refresh(); }

  function label(g, S, Q, it, on) {
    const q = scr(S, Q), x0 = Math.min(q[0][0], q[3][0]), x1 = Math.max(q[1][0], q[2][0]), y0 = Math.min(q[0][1], q[1][1]), y1 = Math.max(q[2][1], q[3][1]);
    const fw = x1 - x0, fh = y1 - y0, lw = fw * 0.82, lh = Math.min(fh * 0.72, lw * 0.62), lx = x0 + (fw - lw) / 2, ly = y0 + (fh - lh) * 0.42;
    if (lw < 26) return;
    const st = stamp(it), c = TONE[st.tone];
    g.save(); g.globalAlpha = S.fade;
    g.shadowColor = "rgba(0,0,0,.48)"; g.shadowBlur = 8; g.fillStyle = on ? "#fffaf0" : "rgba(244,238,226,.93)";
    g.beginPath(); g.roundRect(lx, ly, lw, lh, 3); g.fill(); g.shadowBlur = 0;
    g.fillStyle = `rgb(${c.join(",")})`; g.beginPath(); g.roundRect(lx, ly, lw, Math.max(4, lh * 0.2), [3, 3, 0, 0]); g.fill();
    g.strokeStyle = "rgba(27,18,6,.24)"; g.lineWidth = 1; g.beginPath(); g.roundRect(lx + 0.5, ly + 0.5, lw - 1, lh - 1, 3); g.stroke();
    const fs = clamp(lw / 7.5, 7, 14);
    if (fs < 11) {   /* a phone: the label is too small to read, so it is a blank shipping label in its state's colour, and the chosen box gets a readable tag */
      if (on) { g.strokeStyle = `rgba(${TONE.gold.join(",")},.95)`; g.lineWidth = 2; g.strokeRect(lx - 3, ly - 3, lw + 6, lh + 6); }
      g.restore();
      if (on) { const txt = `${A.cleanTitle(it)} · ${st.word}`; g.save(); g.globalAlpha = S.fade; g.font = `600 13px ${SANS}`; const w = Math.min(S.w - 16, g.measureText(txt).width + 20), x = clamp(lx + lw / 2 - w / 2, 8, S.w - w - 8), y = ly - 34;
        g.fillStyle = "rgba(10,8,6,.86)"; g.beginPath(); g.roundRect(x, y, w, 28, 14); g.fill(); g.strokeStyle = `rgba(${c.join(",")},.9)`; g.lineWidth = 1.5; g.stroke(); g.fillStyle = "#fbf1dd"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(txt, x + 10, y + 14.5, w - 20); g.restore(); }
      return;
    }
    g.fillStyle = "#1b1206"; g.textAlign = "left"; g.textBaseline = "top"; g.font = `600 ${fs}px ${SANS}`;
    const words = A.cleanTitle(it).split(/\s+/), lines = []; let cur = "";
    for (const w of words) { const t = cur ? cur + " " + w : w; if (g.measureText(t).width > lw - 8 && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur);
    const room = Math.max(1, Math.floor((lh * 0.8 - fs * 1.1) / (fs * 1.1)));
    lines.slice(0, room).forEach((l, i) => { let s = l; if (i === room - 1 && lines.length > room) s = l.replace(/\s*\S*$/, "") + "…"; g.fillText(s, lx + 4, ly + lh * 0.24 + i * fs * 1.1, lw - 8); });
    g.font = `700 ${Math.max(7, fs * 0.82)}px ${SANS}`; g.fillStyle = `rgb(${c.map((v) => Math.round(v * 0.45)).join(",")})`; g.textBaseline = "bottom"; g.fillText(st.word, lx + 4, ly + lh - 3, lw - 26);
    if (lw >= 72 && lh >= 42) { g.fillStyle = "rgba(27,18,6,.32)"; const bx = lx + lw - 20, by = ly + lh - 11; for (let k = 0; k < 6; k++) g.fillRect(bx + k * 2.7, by, k % 2 ? 1.1 : 1.8, 7); }
    if (on) { g.strokeStyle = `rgba(${TONE.gold.join(",")},.95)`; g.lineWidth = 2; g.strokeRect(lx - 3, ly - 3, lw + 6, lh + 6); }
    g.restore();
  }

  const scene = {
    label: "The packing room at night. Each box on the floor wears the label of one item you are selling, its stage stamped on it. Tap a box for its next step; tap the scale for the fee and weight check, the desk to stage a new item.",
    hover(x, y, S) { S.canvas.style.cursor = hit(x, y, S) ? "pointer" : "default"; },
    tap(x, y, S) {
      const h = hit(x, y, S); if (!h) return;
      if (h.item) return choose(h.item.id, S);   /* a tap picks the box; marking it sold or shipped is the card's gold button, never a second tap */
      if (h.what === "van") return reveal(inVan().length ? "#s-list" : "#s-sum");
      if (h.what === "scale") { const it = pick(); if (it && it.price > 0) A.feeCheck(it.price); return reveal("#s-comp-v2"); }
      if (h.what === "desk") return reveal("#s-form");
    },
    draw(g, S) {
      const t = S.t, floor = onFloor(), van = inVan();
      swing = S.still ? 1 : Math.min(1, swing + S.dt * 1.6);
      /* the lamp's pool on the chosen box */
      const lp = S.at(lampTo[0], lampTo[1]), lr = S.per(0.16);
      if (sel) { g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(lp[0], lp[1], 0, lp[0], lp[1], lr); gr.addColorStop(0, `rgba(255,200,120,${0.32 * swing * S.fade})`); gr.addColorStop(1, "rgba(255,190,110,0)"); g.fillStyle = gr; g.fillRect(lp[0] - lr, lp[1] - lr, lr * 2, lr * 2); g.restore(); }
      /* subtle tungsten cone from the desk lamp + drifting bay dust/mist motes */
      const lm0 = S.at(LAMP[0], LAMP[1]);
      g.save(); g.globalCompositeOperation = "lighter";
      const cone = g.createLinearGradient(lm0[0], lm0[1], lm0[0] + S.per(0.06), lm0[1] + S.per(0.24));
      cone.addColorStop(0, `rgba(255,214,150,${0.12 * S.fade})`); cone.addColorStop(1, "rgba(255,200,130,0)");
      g.fillStyle = cone; g.beginPath(); g.moveTo(lm0[0] - S.per(0.025), lm0[1]); g.lineTo(lm0[0] + S.per(0.03), lm0[1]); g.lineTo(lm0[0] + S.per(0.18), lm0[1] + S.per(0.24)); g.lineTo(lm0[0] - S.per(0.1), lm0[1] + S.per(0.24)); g.closePath(); g.fill();
      if (!S.still) {
        for (const m of BAY_MOTES) {
          const mv = 0.26 + ((m.v - t * m.sp) % 0.36 + 0.36) % 0.36, mu = m.u + Math.sin(t * 0.42 + m.ph) * 0.011;
          const p = S.at(mu, mv), a = (0.12 + 0.16 * (0.5 + 0.5 * Math.sin(t * 1.05 + m.ph))) * S.fade;
          const col = m.warm ? "255,218,160" : "175,210,235", rr = m.r * 3.1;
          const mg = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], rr); mg.addColorStop(0, `rgba(${col},${a})`); mg.addColorStop(1, `rgba(${col},0)`);
          g.fillStyle = mg; g.fillRect(p[0] - rr, p[1] - rr, rr * 2, rr * 2);
        }
      }
      g.restore();
      /* the lamp itself breathes */
      const lm = S.at(LAMP[0], LAMP[1]), mr = S.per(0.05) * (1 + (S.still ? 0 : 0.06 * Math.sin(t * 1.3)));
      g.save(); g.globalCompositeOperation = "lighter"; const lg = g.createRadialGradient(lm[0], lm[1], 0, lm[0], lm[1], mr); lg.addColorStop(0, `rgba(255,214,150,${0.5 * S.fade})`); lg.addColorStop(1, "rgba(255,200,130,0)"); g.fillStyle = lg; g.fillRect(lm[0] - mr, lm[1] - mr, mr * 2, mr * 2); g.restore();
      /* the labels */
      const shown = pick();   /* the one the card is about */
      floor.slice(0, BOXES.length).forEach((it, i) => label(g, S, BOXES[i].face, it, !!shown && it.id === shown.id));
      /* the van: lights on when something shipped is waiting on its payout */
      if (van.length) { g.save(); g.globalCompositeOperation = "lighter"; const k = S.still ? 0.8 : 0.6 + 0.4 * Math.sin(t * 2.2); for (const v of VLIGHTS) { const p = S.at(v[0], v[1]), r = S.per(0.045); const gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r); gr.addColorStop(0, `rgba(255,170,90,${0.7 * k * S.fade})`); gr.addColorStop(1, "rgba(255,150,70,0)"); g.fillStyle = gr; g.fillRect(p[0] - r, p[1] - r, r * 2, r * 2); } g.restore();
        pill(g, S, VAN, `${van.length} shipped · payout to confirm`); }
      if (!floor.length && !van.length) pill(g, S, DESK, "Nothing in the pipeline yet · tap the desk to stage an item");
      else if (floor.length > BOXES.length) pill(g, S, R(240, 1200, 700, 1240), `${floor.length - BOXES.length} more on the shelves below`);
    },
  };
  function pill(g, S, Q, text) {
    const q = scr(S, Q), cx = (q[0][0] + q[2][0]) / 2, y = Math.min(q[0][1], q[1][1]) - 10;
    g.save(); g.globalAlpha = S.fade; g.font = `500 13px ${SANS}`; const w = Math.min(S.w - 16, g.measureText(text).width + 22), x = clamp(cx - w / 2, 8, S.w - w - 8);
    g.fillStyle = "rgba(8,10,14,.84)"; g.beginPath(); g.roundRect(x, y - 30, w, 30, 15); g.fill(); g.strokeStyle = "rgba(244,212,148,.38)"; g.lineWidth = 1; g.stroke(); g.fillStyle = "#fbf1dd"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(text, x + 11, y - 15, w - 22); g.restore();
  }
  function hit(x, y, S) {
    const floor = onFloor();
    for (let i = 0; i < Math.min(floor.length, BOXES.length); i++) if (inside(x, y, scr(S, grow(BOXES[i].face, BOXES[i].small ? 1.6 : 1.15)))) return { item: floor[i] };
    if (inside(x, y, scr(S, SCALE))) return { what: "scale" };
    if (inside(x, y, scr(S, VAN))) return { what: "van" };
    if (inside(x, y, scr(S, DESK))) return { what: "desk" };
    return null;
  }

  /* ---------- one step, in the room (22 Dec 2026, second room) ----------
     The gold button does the step here, under the painting: a short card with the fewest fields (the rest under "More"), then the box's
     label changes, the card says what changed, and Undo puts back exactly what was there. Every write goes through window.AGORA. */
  const h = PK.h, body = document.body, toast = PK.toast;
  const stepEl = h("section.ag-step", { "aria-label": "One step", hidden: true });
  const nowEl = document.querySelector("[data-place-now]"); if (nowEl) nowEl.after(stepEl);
  let last = null;   // what was just done: { id, title, sub, rec }
  const plus = (d, n) => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
  const fieldOf = (label, input, hint) => h("label.ag-f", null, h("span", null, label), input, hint ? h("small", null, hint) : null);
  const num = (name, value, req) => h("input", { name, type: "number", inputmode: "decimal", step: "0.01", min: "0", value: value == null ? "" : String(value), required: !!req });
  const more = (label, ...kids) => h("details.ag-more", null, h("summary", null, label), h("div.ag-more-in", null, ...kids));
  function closeStep() { stepEl.hidden = true; stepEl.replaceChildren(); body.classList.remove("ag-stepping"); }
  function showStep(kicker, title, nodes, saveLabel, save) {
    last = null;
    const msg = h("p.ag-msg", { role: "status" });
    const ok = h("button.place-go", { type: "submit" }, saveLabel);
    const no = h("button.place-also", { type: "button", onclick: () => { closeStep(); if (PL) PL.refresh(); } }, "Cancel");
    const form = h("form.place-card.ag-card", { novalidate: true }, h("p.place-kicker", null, kicker), h("h2.place-title", null, title), ...nodes, msg, h("div.place-acts", null, ok, no));
    form.addEventListener("submit", async (e) => { e.preventDefault(); if (ok.disabled) return; ok.disabled = true; msg.textContent = ""; try { await save(form, msg); } catch (err) { msg.textContent = (err && err.message) || "That didn't save. Nothing changed."; } ok.disabled = false; });
    stepEl.replaceChildren(form); stepEl.hidden = false; body.classList.add("ag-stepping");
    requestAnimationFrame(() => { try { stepEl.scrollIntoView({ block: "start" }); } catch (_) { stepEl.scrollIntoView(); } });
  }
  function undo(rec) {
    if (!rec || rec.undone) return; rec.undone = true;
    A.undo(rec).then(() => { if (last && last.rec === rec) last = null; A.paint(); if (PL) PL.refresh(); toast("Put back as it was."); })
      .catch((e) => { rec.undone = false; toast(e.message); });
  }
  function done(rec, title, sub) {
    closeStep(); A.paint();
    last = { id: rec.before.id, title, sub, rec };
    choose(rec.before.id);
    /* the card under the painting says what changed and carries Undo; no second Undo in a toast to linger over the next step */
    window.scrollTo({ top: 0, behavior: PL && PL.scene && PL.scene.S && PL.scene.S.still ? "auto" : "smooth" });
  }
  const oneTap = (p, title, sub) => p.then((rec) => done(rec, title, typeof sub === "function" ? sub(rec) : sub)).catch((e) => toast(e.message));

  function holdStep(it) {
    const b = A.blockerOf(it), sku = A.skuOf(it), checks = A.readyList(it), needPrice = !(+it.price > 0);
    const boxes = (checks.length ? checks : ["It's ready to list"]).map((c) => h("label.ag-check", null, h("input", { type: "checkbox", value: c }), h("span", null, c)));
    const name = h("input", { name: "name", maxlength: "120", value: A.cleanTitle(it), autocomplete: "off", required: true });
    const band = sku && sku.band && sku.band !== "no draft price" ? `Your draft range: ${sku.band}` : null;
    const price = num("price", needPrice ? "" : it.price, needPrice);
    const note = h("textarea", { name: "note", rows: "3", maxlength: "600", placeholder: "Condition, what's included, any marks" });
    showStep(b.state === "parked" ? "Parked · " + (it.batch || "") : "On hold · " + (it.batch || ""), `Take ${A.cleanTitle(it)} off hold`, [
      h("p.ag-hold", null, b.text),
      h("fieldset.ag-checks", null, h("legend", null, "Tick each one once it's true"), ...boxes),
      fieldOf("The name you'll list it under", name),
      needPrice ? fieldOf("Asking price ($)", price, band) : null,
      more("More: asking price, a note for buyers", needPrice ? null : fieldOf("Asking price ($)", price, band), fieldOf("What a buyer should know (goes in the listing text)", note)),
    ], "Take it off hold", (form) => {
      const ticked = boxes.map((l) => l.querySelector("input")), missing = ticked.filter((x) => !x.checked);
      if (missing.length) { missing[0].focus(); throw Error(`Tick ${missing.length === ticked.length ? "each one" : "the rest"} once it's true. Until then it stays on hold.`); }
      const nm = name.value.trim();
      return A.clearHold(it, { name: nm, checks: ticked.map((x) => x.value), note: note.value, price: price.value }).then((rec) =>
        done(rec, `${nm} is off hold`, `Ready to list at ${money(rec.after.price)}. ${ticked.map((x) => x.value).join(". ")}.`));
    });
  }
  function listStep(it) {
    const text = h("textarea", { name: "text", rows: "7", "aria-label": "Listing text" }); text.value = A.listingText(it);
    const copy = h("button.place-also.ag-copy", { type: "button" }, "Copy the text");
    const gapAt = () => text.value.indexOf("[What you've checked");
    copy.addEventListener("click", async () => {
      const g = gapAt(); if (g >= 0) { text.focus(); text.setSelectionRange(g, text.value.indexOf("]", g) + 1); toast("Fill in what you have checked first"); return; }
      const box = document.getElementById("s-copy-box"); if (box) box.value = text.value;
      try { await navigator.clipboard.writeText(text.value); toast("Copied. Paste it into Facebook Marketplace."); } catch (_) { text.select(); document.execCommand("copy"); toast("Copied."); }
    });
    showStep(`To list · ${money(it.price)}`, `List ${A.cleanTitle(it)}`, [
      fieldOf("Your listing text: fill in the brackets, then copy it", text),
      copy,
      h("p.ag-note", null, "Once it's up on Facebook Marketplace, tap It's listed."),
    ], "It's listed", () => A.list(it).then((rec) => done(rec, `Listed: ${A.cleanTitle(it)}`, `Up today at ${money(it.price)}. The room counts the days.`)));
  }
  function soldStep(it) {
    const t = PK.day(), price = num("price", it.price, true);
    const on = h("input", { name: "saleDate", type: "date", value: t, max: t, required: true }), by = h("input", { name: "shipBy", type: "date", value: plus(t, 3), required: true });
    showStep(`Listed · ${money(it.price)}`, `${A.cleanTitle(it)} sold`, [
      fieldOf("What it sold for ($)", price),
      more("More: the day it sold, ship by", fieldOf("Sold on", on), fieldOf("Ship by", by, "Set to three days from today; change it to what the buyer was promised.")),
    ], "It sold", () => A.sell(it, { price: price.value.trim(), saleDate: on.value, shipBy: by.value }).then((rec) =>
      done(rec, `Sold: ${A.cleanTitle(it)}`, `For ${money(rec.after.soldPrice)}. Ship it by ${nice(rec.after.shipBy)}; it's on your deadlines.`)));
  }
  function shipStep(it) {
    const t = PK.day(), post = num("shipping", null, true), pack = num("packaging", it.packaging > 0 ? it.packaging : null, true);
    const fee = num("fee", A.feeGuess(it, it.soldPrice), true), on = h("input", { name: "shipDate", type: "date", value: t, max: t, required: true });
    const track = h("input", { name: "tracking", maxlength: "100", autocomplete: "off", value: it.tracking || "" });
    showStep(`Sold · ${money(it.soldPrice)}`, `Ship ${A.cleanTitle(it)}`, [
      fieldOf("Postage ($)", post),
      fieldOf("Packaging ($)", pack, "What the box, tape and padding cost. 0 if you had them."),
      more("More: the marketplace fee, the day, tracking", fieldOf("Marketplace fee ($)", fee, "Worked out from the fee you set when you staged it."), fieldOf("Shipped on", on), fieldOf("Tracking number (optional)", track)),
    ], "Shipped", () => A.ship(it, { shipping: post.value.trim(), packaging: pack.value.trim(), fee: fee.value.trim(), shipDate: on.value, tracking: track.value }).then((rec) =>
      done(rec, `Shipped: ${A.cleanTitle(it)}`, `You keep ${money(SEL.actual(rec.after))} once the payout lands.`)));
  }

  /* ---------- the next step for one item ---------- */
  function step(it) {
    const b = A.blockerOf(it), name = A.cleanTitle(it);
    if (it.stage === "sold") return { title: `Ship ${name}`, sub: [it.shipBy ? "Ship by " + nice(it.shipBy) : null, it.soldPrice != null ? "sold for " + money(it.soldPrice) : null].filter(Boolean).join(" · "), action: "Mark it shipped", go: () => shipStep(it) };
    if (it.stage === "shipped") {
      const plan = A.payoutPlan(it);
      return it.orderVersion === 1 && plan.ok
        ? { title: `Confirm the payout for ${name}`, sub: `Once ${money(plan.amount)} is in your account. Nothing is moved from here.`, action: "The payout arrived", go: () => oneTap(A.payout(it), `Payout recorded: ${money(plan.amount)}`, `${name} is done. It counts with your other money in Prometheus.`) }
        : { title: `Check the payout for ${name}`, sub: plan.error || "An older sale: check its payout by hand.", action: "Open it", go: () => reveal("#s-list") };
    }
    if (it.stage === "listed") { const d = A.listedFor(it); return { title: d >= 7 ? `${name} has been up ${d} days` : `${name} is listed`, sub: d >= 7 ? "Relist it, or lower the price, to bring it back to the top." : `Listed ${d === 0 ? "today" : d + " day" + (d === 1 ? "" : "s") + " ago"} at ${money(it.price)}.`, action: d >= 7 ? "I relisted it" : "It sold", go: () => (d >= 7 ? oneTap(A.relist(it), `Relisted: ${name}`, "The room counts from today.") : soldStep(it)) }; }
    if (b) return { title: b.state === "parked" ? `${name} is parked` : `Before listing ${name}`, sub: b.text, action: "Clear the hold", go: () => holdStep(it) };
    return { title: `List ${name}`, sub: `Asking ${money(it.price)}${SEL.predicted(it) != null ? ", you keep about " + money(SEL.predicted(it)) : ""}.`, action: "Write the listing text", go: () => listStep(it) };
  }
  function pick() { const all = open(); return (sel && all.find((x) => x.id === sel)) || all.find((x) => !A.blockerOf(x)) || all[0]; }
  function now() {
    const all = open();
    if (last) {
      const it = A.items().find((x) => x.id === last.id), still = it && all.find((x) => x.id === it.id), next = still ? step(it) : null, other = !still && all.find((x) => !A.blockerOf(x)) || all[0];
      return { kicker: "Done" + (still ? " · " + stamp(it).word : ""), title: last.title, sub: last.sub,
        action: next ? next.action : other ? `Next: ${A.cleanTitle(other)}` : "Stage an item",
        go: () => { if (next) { last = null; next.go(); } else if (other) choose(other.id); else { last = null; if (PL) PL.refresh(); reveal("#s-form"); } },
        also: { label: "Undo", go: () => undo(last && last.rec) } };
    }
    const it = pick();
    if (!it) return { kicker: "The packing room", title: "Stage the first thing to sell", sub: "Shipping only. Each item gets a box here once it is staged.", action: "Stage an item", go: () => reveal("#s-form") };
    const s = step(it), st = stamp(it);
    const alt = it.stage === "staged" && !A.blockerOf(it) ? { label: "It's listed", go: () => oneTap(A.list(it), `Listed: ${A.cleanTitle(it)}`, `Up today at ${money(it.price)}. The room counts the days.`) }
      : it.stage === "listed" && A.listedFor(it) >= 7 ? { label: "It sold", go: () => soldStep(it) }
      : { label: "Stage another", go: () => reveal("#s-form") };
    return { kicker: `${st.word} · ${it.batch || "the pipeline"}`, ...s, also: alt };
  }

  /* ---------- the shelves ---------- */
  function boxCard(g, w, ht, it) {
    const bg = g.createLinearGradient(0, 0, 0, ht); bg.addColorStop(0, "#5a4129"); bg.addColorStop(1, "#2a1d12"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = w / 30; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, ht * 0.18); g.stroke();
    label(g, { at: (u, v) => [u * w, v * ht], fade: 1 }, [[0.1, 0.24], [0.9, 0.24], [0.9, 0.86], [0.1, 0.86]], it, false);
  }
  function door(g, w, ht, d) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#2a2016"); bg.addColorStop(1, "#0b0907"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = "#f4d494"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round"; g.save(); g.translate(w / 2, ht / 2); g.scale(w / 140, w / 140); g.stroke(new Path2D(d)); g.restore();
  }
  const TOOLS = [
    ["stage", "Stage an item", "Price, fee and what you keep", "#s-form", "M-30 -10h60v40h-60z M-30 -10l10 -18h40l10 18 M0 -28v18"],
    ["copy", "Listing text", "Shipping-only copy, ready to paste", "#s-copy-box", "M-24 -30h40l10 10v50h-50z M-14 -6h28 M-14 6h28 M-14 18h18"],
    ["goal", "The $20,000 payoff", "What this batch covers", "#s-goal", "M0 -30a30 30 0 1 0 .1 0 M0 -30v30l20 14"],
    ["sum", "Pipeline totals", "Expected and banked", "#s-sum", "M-30 26v-20 M-10 26v-36 M10 26v-26 M30 26v-48"],
    ["stale", "Relist radar", "Listings up a week or more", "#s-stale", "M0 0m-28 0a28 28 0 1 0 56 0a28 28 0 1 0 -56 0 M0 0l20 -16"],
    ["drift", "Predicted against actual", "How close the estimates were", "#s-drift", "M-34 16l18 -16l14 10l26 -26 M18 -16h10v10"],
    ["fees", "Fees and box weight", "Every marketplace that ships", "#s-comp-v2", "M-30 20h60 M0 20v-44 M-26 -14h52 M-26 -14l-10 22h20z M26 -14l-10 22h20z"],
    ["supplies", "Shipping supplies", "Boxes, mailers, tape on hand", "#s-sup-form", "M-28 -12h56v40h-56z M-28 -12l28 -16l28 16"],
    ["batches", "Batches", "Net by batch", "#s-batches", "M-28 -24h56v14h-56z M-28 -4h56v14h-56z M-28 16h56v14h-56z"],
  ];
  function shelves() {
    const all = open();
    return [
      all.length ? { id: "items", title: "In the pipeline", note: "The ones that need you first", shape: "square", items: all.map((it) => ({ id: it.id, title: A.cleanTitle(it), sub: `${stamp(it).word} · ${money(it.price)}`, art: { sig: "i" + it.id + it.stage + stamp(it).word + it.title.length, draw: (g, w, ht) => boxCard(g, w, ht, it) }, open: () => { choose(it.id); window.scrollTo({ top: 0, behavior: "smooth" }); } })) } : null,
      { id: "tools", title: "The packing room", shape: "square", items: TOOLS.map(([id, t, s, q, d]) => ({ id, title: t, sub: s, art: { sig: "o" + id, draw: (g, w, ht) => door(g, w, ht, d) }, open: () => reveal(q) })) },
    ];
  }

  /* the old picture (stage.js: the pipeline from staged to closed) lives with the tools now */
  const box = PK.h("section.glass.s-stagebox", { id: "s-stagebox", "aria-label": "The pipeline" }, PK.h("h2", null, "The pipeline, staged to closed"), PK.h("div.s-stage-frame"));
  const app = document.getElementById("app"); if (app) { const list = document.getElementById("s-list"); const at = list && list.closest(".glass"); if (at) at.after(box); else app.append(box); }
  window.AGORA_STAGE_MOUNT = (o) => PK.inset(box.querySelector(".s-stage-frame"), o);

  PL = PK.place({ scene, now, shelves, desk: { title: "The packing room's tools", note: "Staging, listing text, totals, the relist radar, fees, supplies and batches" } });
  /* an item just staged comes to the front: its box is chosen and the card gives its next step */
  let known = new Set(A.items().map((x) => x.id));
  addEventListener("pk:store", () => { const ids = A.items().map((x) => x.id), fresh = ids.filter((id) => !known.has(id)); known = new Set(ids); if (fresh.length) choose(fresh[fresh.length - 1]); else if (PL) PL.refresh(); });
  /* the list in the tools below opens the same step here, in the room */
  function openStep(id, kind) {
    const it = A.items().find((x) => x.id === id); if (!it) return;
    choose(id);
    if (kind === "listed" && it.stage === "staged" && !A.blockerOf(it)) return oneTap(A.list(it), `Listed: ${A.cleanTitle(it)}`, `Up today at ${money(it.price)}. The room counts the days.`);
    step(it).go();
  }
  window.__agoraRoom = { at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), boxes: BOXES, sel: () => sel, floor: () => onFloor().map((x) => x.id), choose, open: openStep, step: () => (stepEl.hidden ? null : stepEl.querySelector(".place-title").textContent), last: () => last && last.title };
})();
