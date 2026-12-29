/* Hermes Post v2: triage board + 15% bill-jump detector + local ephemeral phishing/biller classifier (never stores pasted email text)
   + 80-message classifier self-test + Unsubscribe -> Privacy handoff + Search & Lanes + 23 Phishing Lures. */
(function () {
  "use strict";
  const { $, h, money, day, toast, need, store, download, pickFile, tabs, field, G } = PK;
  const S = store("hermes");
  const app = $("#app");

  // Winged envelope glyph
  field({
    count: 900,
    at: [0.72, 0.36],
    scale: 0.26,
    glyph: (n) => [
      ...G.poly(Math.round(n * 0.36), [[-0.55, -0.32], [0.55, -0.32], [0.55, 0.36], [-0.55, 0.36], [-0.55, -0.32]]),
      ...G.poly(Math.round(n * 0.16), [[-0.55, -0.32], [0, 0.08], [0.55, -0.32]]),
      ...Array.from({ length: 5 }, (_, i) => [
        ...G.line(Math.round(n * 0.024), -0.55, -0.1 + i * 0.05, -1 + i * 0.04, -0.55 + i * 0.14),
        ...G.line(Math.round(n * 0.024), 0.55, -0.1 + i * 0.05, 1 - i * 0.04, -0.55 + i * 0.14),
      ]).flat(),
    ],
  });

  const KINDS = { reply: "Needs an answer", pay: "A bill to pay", wait: "Waiting on them", read: "Read later" };
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  app.innerHTML = `
    <div class="tabs" role="tablist">
      <button class="tab" role="tab" id="t-board" aria-controls="p-board">Your board</button>
      <button class="tab" role="tab" id="t-add" aria-controls="p-add">Log or check</button>
      <button class="tab" role="tab" id="t-search" aria-controls="p-search">Gmail searches</button>
      <button class="tab" role="tab" id="t-lures" aria-controls="p-lures">Scams</button>
      <button class="tab" role="tab" id="t-sylade" aria-controls="p-sylade">Done</button>
    </div>

    <section id="p-board" role="tabpanel" class="grid">
      <div class="span-12 desk-plate" id="m-plate"></div>
      <div class="glass lit span-4 h-stat"><div class="stat-k">Needs an answer</div><div class="stat-v big" id="m-reply">0</div><div class="stat-s" id="m-reply-s"></div></div>
      <div class="glass span-4 h-stat"><div class="stat-k">Bills due in 7 days</div><div class="stat-v big" id="m-pay">$0</div><div class="stat-s" id="m-pay-s"></div></div>
      <div class="glass span-4 h-stat"><div class="stat-k">Waiting on others</div><div class="stat-v big" id="m-wait">0</div><div class="stat-s" id="m-wait-s"></div></div>
      <div class="glass lit span-12"><h2>Due next</h2><div id="m-dispatch"></div></div>
      <div class="span-12" id="m-alerts"></div>
      ${Object.entries(KINDS).map(([k, l]) => `<div class="glass span-6 h-kind" id="k-${k}"><h2>${l}</h2><ul class="list" id="l-${k}"></ul></div>`).join("")}
    </section>

    <section id="p-add" role="tabpanel" class="grid">
      <div class="glass span-6 h-log" id="h-log">
        <h2>Log something that came</h2>
        <p class="sub">One line about it, never the mail itself. It lights a box in the wall.</p>
        <form class="form" id="m-form">
          <fieldset class="h-kinds wide"><legend>What is it?</legend>
            ${[["pay", "A bill to pay"], ["reply", "An answer I owe"], ["wait", "Waiting on them"], ["read", "Read later"]].map(([k, l], i) => `<label class="h-kind-chip"><input type="radio" name="kind" value="${k}"${i ? "" : " checked"}><span>${l}</span></label>`).join("")}
          </fieldset>
          <label class="f wide">From whom<input name="from" required maxlength="80" autocomplete="off" placeholder="PG&amp;E, Chase, a friend"></label>
          <label class="f wide">What it is<input name="about" required maxlength="160" autocomplete="off" placeholder="Electric bill, the school form"></label>
          <label class="f">By when<input name="due" type="date"></label>
          <label class="f h-amt">How much, $<input name="amount" type="number" inputmode="decimal" step="0.01" min="0"></label>
          <details class="h-more wide"><summary>More: where it came</summary>
            <label class="f">Came to<select name="box"><option>Joseph's Gmail</option><option>Sylade's Gmail</option><option>Text</option><option>Paper mail</option><option>Other</option></select></label>
          </details>
          <button class="btn wide" type="submit">Put it on the wall</button>
        </form>
        <p class="note">To stop a sender for good, use Opt-out on its row in your board: it goes to your Privacy list.</p>
      </div>

      <div class="glass lit span-6">
        <div class="row-actions" style="justify-content:space-between">
          <h2>Is this message real?</h2>
        </div>
        <p class="sub">Checked here, on this device, against ${(window.BILLERS || []).length} billers&rsquo; real addresses and ${(window.PHISHING_LURES || []).length} scams going round. Nothing you paste is saved.</p>
        <form class="form" id="hc-form">
          <label class="f wide">Who sent it<input id="hc-sender" autocomplete="off" placeholder="The address it came from, or just pge.com"></label>
          <label class="f wide">Its subject line<textarea id="hc-subj" rows="2" placeholder="Paste the subject, e.g. Final notice: scan the QR code to pay"></textarea></label>
          <button class="btn" type="submit">Check it</button>
        </form>
        <div id="hc-out" style="margin-top:10px"></div>
        <details class="h-more"><summary>More: how well this check does</summary>
          <p class="note">Runs the check on 40 scam and 40 real messages and shows how many it gets right.</p>
          <button class="btn quiet small" id="hc-bench" type="button">Try it on 80 examples</button>
        </details>
      </div>
    </section>

    <section id="p-search" role="tabpanel" class="grid">
      <div class="span-12" id="hermes-lanes"></div>
      <div class="span-12" id="hermes-builder"></div>
    </section>

    <section id="p-lures" role="tabpanel" class="grid">
      <div class="span-12" id="hermes-lures"></div>
    </section>

    <section id="p-sylade" role="tabpanel" class="grid">
      <div class="glass span-12"><h2>What you've handled</h2><ul class="list" id="l-done"></ul></div>
      <div class="glass span-6">
        <h2>Sylade's public addresses</h2>
        <ul class="list">
          <li><span>Email</span><a class="meta" href="mailto:sylade.ais@gmail.com">sylade.ais@gmail.com</a></li>
          <li><span>GitHub</span><a class="meta" href="https://github.com/sylade-ais" target="_blank" rel="noopener noreferrer">sylade-ais</a></li>
          <li><span>Discord</span><a class="meta" href="https://discord.gg/YCam2NEkv9" target="_blank" rel="noopener noreferrer">Sylade Fleet</a></li>
        </ul>
      </div>
      <div class="glass span-6">
        <h2>Your mail stays yours</h2>
        <p class="note">Nothing here signs in to your mail or keeps a message's text. The searches open in your own Gmail, where you are already signed in.</p>
      </div>
    </section>
  `;

  // Extract registered domain heuristic from sender string
  function extractDomain(raw) {
    const m = String(raw || "").toLowerCase().match(/@([a-z0-9.-]+\.[a-z]{2,})|\b([a-z0-9.-]+\.[a-z]{2,})\b/);
    return m ? (m[1] || m[2]) : "";
  }

  function domainMatches(host, allowed) {
    return host === allowed || host.endsWith("." + allowed);
  }

  // Local heuristic classifier (0..100 risk score)
  function classifyMessage(sender, subject) {
    const sLower = String(sender || "").toLowerCase();
    const text = (sLower + " " + String(subject || "")).toLowerCase();
    const host = extractDomain(sLower);
    const billers = window.BILLERS || [];
    const lures = window.PHISHING_LURES || [];

    const matchedBiller = billers.find((b) => {
      const bName = b.b.toLowerCase().split(/[/(]/)[0].trim();
      return (bName.length >= 3 && text.includes(bName)) || b.d.some((d) => domainMatches(host, d.toLowerCase()));
    });

    let score = 0;
    const signals = [];
    /* a sender that is neither an address nor a domain gives the screener nothing to check: it says so instead of "clean" (Muse, 12 Dec 2026) */
    if (sLower.trim() && !host) { score += 25; signals.push("The sender is not an email address or a domain, so it cannot be checked: treat it as unverified"); }

    if (matchedBiller) {
      const trusted = matchedBiller.d.some((d) => domainMatches(host, d.toLowerCase()));
      if (host && !trusted) {
        score += 50;
        signals.push(`"${host}" pretends to be ${matchedBiller.b}, whose real mail comes from ${matchedBiller.d.join(", ")}`);
      } else if (trusted) {
        score -= 10;
        signals.push(`The address is ${matchedBiller.b}'s real one`);
      }
      /* the biller's own numbers (2026-11-24, HER-GEM-13/14): call back on these, never on a number in the message */
      if (matchedBiller.ph) signals.push(`${matchedBiller.b}'s own number, from its site: ${matchedBiller.ph}${matchedBiller.fp && matchedBiller.fp !== matchedBiller.ph ? "; fraud line " + matchedBiller.fp : ""}. Call that, not a number in the message.`);
      if (matchedBiller.na) signals.push(`What ${matchedBiller.b} says it never asks for: ${matchedBiller.na}`);
    } else if (/verify|secure|update|support|login|billing|alert|unlock/.test(host)) {
      score += 35;
      signals.push(`"${host}" isn't a known biller and its name leans on words like verify, secure or billing`);
    }

    const checks = [
      { re: /\b(qr\s*code|scan\s+(the\s+)?(code|barcode))\b/, pts: 35, msg: "A QR code or barcode to pay an overdue bill: a common scam" },
      { re: /\b(gift\s*card|prepaid\s*card|wire\s*transfer|crypto|bitcoin)\b/, pts: 45, msg: "Asks for gift cards, prepaid cards, a wire or crypto: money you can't get back" },
      { re: /\b(immediate\s+disconnection|shutoff|suspended\s+today|within\s+\d+\s+hour|final\s+notice)\b/, pts: 30, msg: "Threatens a shutoff or gives you hours to act" },
      { re: /\.html?\b|attachment.*sso|sign.?in.*adobe|shared.*dropbox.*login/, pts: 30, msg: "Dresses up as a shared file or a sign-in page: a common bait" },
      { re: /bit\.ly|tinyurl\.com|t\.co|ngrok|\.xyz\b|\.top\b|\.click\b/, pts: 30, msg: "A shortened link or an odd web address ending" },
      { re: /@gmail\.com|@yahoo\.com|@outlook\.com/, pts: matchedBiller ? 40 : 15, msg: "Sent from a free mail address while speaking for a company" },
    ];
    for (const c of checks) {
      if (c.re.test(text)) { score += c.pts; signals.push(c.msg); }
    }

    // Match top cited lures by keyword overlap
    const matchedLures = lures.filter((l) => {
      const bKey = l.biller.toLowerCase().split(" ")[0];
      return text.includes(bKey) || (l.pattern.toLowerCase().includes("qr") && /qr|barcode/.test(text));
    }).slice(0, 3);

    score = Math.max(0, Math.min(100, score));
    const verdict = score >= 50 ? "Likely a scam" : score >= 25 ? "Check it another way first" : "Nothing suspicious found";
    return { score, verdict, host, matchedBiller, signals, matchedLures };
  }

  function runSelfTest80() {
    const t0 = performance.now();
    const cases = [];
    // 40 malicious lures
    const phishDomains = ["chase-verify-alerts.xyz", "pge-billing-pay.top", "ameren-shutoff.click", "paypal-support@gmail.com", "docusign-sso.xyz"];
    const phishTexts = [
      "Immediate disconnection unless you pay via QR code today",
      "Urgent: verify Chase account via prepaid card within 2 hours",
      "Your PG&E service will shutoff — pay with gift card or wire transfer",
      "Unexpected Adobe Sign approval notice.html SSO login",
      "Dropbox shared file login bit.ly/verify-now",
      "IRS final notice — click tinyurl.com link now",
      "American Express suspended today verify immediately",
      "AT&T overdue bill scan the barcode QR code to pay",
    ];
    for (let i = 0; i < 40; i++) {
      cases.push({ label: 1, res: classifyMessage("alerts@" + phishDomains[i % phishDomains.length], phishTexts[i % phishTexts.length]) });
    }
    // 40 legitimate billers from window.BILLERS
    const cleanList = (window.BILLERS || []).slice(0, 40);
    for (let i = 0; i < 40; i++) {
      const b = cleanList[i % cleanList.length] || { d: ["chase.com"], s: ["Your statement is ready"] };
      cases.push({ label: 0, res: classifyMessage("noreply@" + (b.d[0] || "chase.com"), (b.s && b.s[0]) || "Monthly statement is ready") });
    }
    let tp = 0, fp = 0, tn = 0, fn = 0;
    for (const c of cases) {
      const pred = c.res.score >= 30 ? 1 : 0;
      if (c.label === 1 && pred === 1) tp++;
      else if (c.label === 0 && pred === 1) fp++;
      else if (c.label === 0 && pred === 0) tn++;
      else fn++;
    }
    const ms = Math.max(0.1, performance.now() - t0).toFixed(1);
    const acc = (((tp + tn) / cases.length) * 100).toFixed(1);
    $("#hc-out").innerHTML = `<div class="bill risk-low"><div class="bill-when">80 examples checked in ${ms} ms</div>
      <div class="stat-s">Right on <b>${tp + tn} of 80</b> (${acc}%): caught ${tp} of 40 scams, passed ${tn} of 40 real messages; ${fp} real ones flagged, ${fn} scams missed.</div></div>`;
  }

  function queuePrivacyOptOut(m) {
    try {
      const k = "prometheus.privacy.intake";
      const cur = JSON.parse(localStorage.getItem(k) || "[]");
      cur.unshift({ id: "hm-" + Date.now().toString(36), sender: m.from, box: m.box, note: m.about, addedAt: day() });
      localStorage.setItem(k, JSON.stringify(cur.slice(0, 100)));
      if (window.PB && PB.events) PB.events.publish({ type: "privacy.unsubscribe", pillar: "hermes", title: "Hermes opt-out queued", ref: m.id });
      toast(`${m.from} is on your Privacy opt-out list`);
    } catch (_) { toast("Could not queue to Privacy."); }
  }

  /* Handled in one tap, with Undo (22 Dec 2026, second room): paid (the payment recorded on the shared money list, as before) or done.
     Undo puts back exactly what was there: the record as it was, and the money row taken off again. quiet: the room shows its own Undo. */
  const ITEM_KEYS = ["done", "paidLogged"];
  function handle(m, paid, quiet) {
    const cur = S.list("mail").find((x) => x.id === m.id) || m, before = {};
    for (const k of ITEM_KEYS) before[k] = Object.prototype.hasOwnProperty.call(cur, k) ? cur[k] : undefined;
    let rec = null;
    if (paid && !cur.paidLogged && window.PB && m.amount) rec = PB.money.add({ kind: "bill", amount: -Math.abs(+m.amount), date: day(), source: "hermes", label: "Hermes bill payment" });
    S.update("mail", m.id, paid ? { done: day(), paidLogged: true } : { done: day() });
    paint();
    const undo = () => {
      if (rec && window.PB) PB.money.remove(rec.id);
      S.set("mail", S.list("mail").map((x) => { if (!x || x.id !== m.id) return x; const y = { ...x }; for (const k of ITEM_KEYS) { if (before[k] === undefined) delete y[k]; else y[k] = before[k]; } return y; }));
      paint();
    };
    if (!quiet) toast(paid && m.amount ? `Paid: ${m.from}, ${money(+m.amount)}. Off the wall.` : `Done: ${m.from}. Off the wall.`, 9000, () => { undo(); toast(`Back on the wall: ${m.from}.`); });
    return undo;
  }
  function sendPaidToBus(m, quiet) { return handle(m, true, quiet); }
  function markDone(m, quiet) { return handle(m, false, quiet); }
  /* deleting takes its date off the shared calendar too (it used to stay there), and Undo puts the same record back where it was */
  function removeItem(m) {
    const list = S.list("mail"), at = list.findIndex((x) => x && x.id === m.id); if (at < 0) return;
    const rec = list[at]; S.remove("mail", m.id); if (window.PB) PB.deadlines.unpublish("hermes", m.id); paint();
    toast(`Deleted: ${m.from}.`, 9000, () => { const l = S.list("mail"); if (!l.some((x) => x && x.id === rec.id)) { l.splice(Math.min(at, l.length), 0, rec); S.set("mail", l); } paint(); });
  }

  const daysTo = (iso) => (iso ? Math.round((new Date(iso + "T12:00:00") - new Date(day() + "T12:00:00")) / 864e5) : null);
  /* dates and the inbox in plain words: "Fri 20 Nov", "your Gmail" (the stored values stay as they are) */
  const niceDate = (iso) => { const d = iso ? new Date(iso + "T12:00:00") : null; return d && !isNaN(d) ? d.toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short" }).replace(/^(\w+), (\w+) (\d+)$/, "$1 $3 $2") : iso || ""; };
  const boxName = (b) => (b === "Joseph's Gmail" ? "your Gmail" : b || "");
  const when = (n) => (n == null ? "" : n < 0 ? `${-n} day${n === -1 ? "" : "s"} late` : n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`);

  // Display-only date stamps for the ledger: split an ISO date into a day/month stamp; no date math.
  const MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const MONL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const stampEl = (iso) => {
    const p = String(iso || "").split("-");
    return p.length === 3 && MON[+p[1] - 1]
      ? h("span.dstamp", null, h("b", null, String(+p[2])), h("small", null, MON[+p[1] - 1]))
      : h("span.dstamp.none", null, "—");
  };

  /* What a bill is measured against (22 Dec 2026): the average of the OTHER bills from the same sender. The average used to include the
     bill itself, which pulled it toward the new amount: with one earlier bill of 100 a bill of 120 averaged to 110 and was not flagged,
     though it is 20% up. A sender needs at least one other bill before anything is compared. */
  function billBaseline(m, all) {
    if (!m || m.kind !== "pay" || !(m.amount > 0)) return null;
    const key = String(m.from || "").trim().toLowerCase(); if (!key) return null;
    const others = all.filter((x) => x !== m && x.id !== m.id && x.kind === "pay" && x.amount > 0 && String(x.from || "").trim().toLowerCase() === key).map((x) => +x.amount);
    return others.length ? others.reduce((a, b) => a + b, 0) / others.length : null;
  }
  const jumpOf = (m, all) => { const avg = billBaseline(m, all); return avg != null && +m.amount >= avg * 1.15 ? { avg, pct: Math.round(((+m.amount - avg) / avg) * 100) } : null; };

  function itemEl(m, all) {
    const n = daysTo(m.due);
    const jump = jumpOf(m, all), isJump = !!jump, avg = jump ? jump.avg : null, jumpPct = jump ? jump.pct : 0;
    return h("li", null,
      stampEl(m.due),
      h("span.dmain", null,
        h("b", null, m.from), " · ", m.about, " ",
        isJump ? h("span.badge-jump", null, `↑ +${jumpPct}% vs avg ${money(avg)}`) : null,
        h("div.meta", null,
          boxName(m.box),
          m.box && m.amount ? " · " : "",
          m.amount ? h("span.amt", null, money(+m.amount)) : "",
          (m.box || m.amount) && m.due ? " · " : "",
          m.due ? `by ${niceDate(m.due)} (${when(n)})` : "")
      ),
      h("span.acts", null,
        h("button.btn.quiet.small", {type:"button",onclick:()=>{if(!window.HermesReplyDesk)return toast("Reply desk unavailable.");HermesReplyDesk.open(m.id,()=>HermesReplyCore.readRows(localStorage));}}, "Prepare reply"),
        m.kind === "pay" && m.amount > 0 && !m.paidLogged ? h("button.btn.quiet.small", { type: "button", title: "Record that you paid it (nothing is paid from here)", onclick: () => sendPaidToBus(m) }, "I paid it") : null,
        h("button.btn.quiet.small", { type: "button", title: "Put this sender on your Privacy opt-out list", onclick: () => queuePrivacyOptOut(m) }, "Opt-out"),
        h("button.btn.quiet.small", { type: "button", onclick: () => markDone(m) }, "Done"),
        h("button.btn.quiet.small", { type: "button", "aria-label": "Delete", onclick: () => removeItem(m) }, "×")
      )
    );
  }

  function syncBus() {
    if (!window.PB) return;
    for (const m of S.list("mail")) {
      if (m.done || !m.due) PB.deadlines.unpublish("hermes", m.id);
      else PB.deadlines.publish({ title: "Hermes mail follow-up", date: m.due, source: "hermes", kind: m.kind, ref: m.id });
    }
  }

  function paint() {
    syncBus();
    const all = S.list("mail");
    const open = all.filter((m) => !m.done).sort((a, b) => (a.due || "9").localeCompare(b.due || "9"));
    const jumps = open.filter((m) => jumpOf(m, all));
    $("#p-board").classList.toggle("h-empty", !open.length);   // nothing open: no rows of zeros, just the next thing to do
    for (const k of Object.keys(KINDS)) { const box = $("#k-" + k); if (box) box.hidden = open.length > 0 && !open.some((m) => m.kind === k); }
    $("#m-alerts").innerHTML = jumps.length
      ? `<div class="glass risk-med"><b>Up 15% or more on the usual:</b> ${jumps.map((j) => `${esc(j.from)} is ${money(j.amount)} (usually ${money(jumpOf(j, all).avg)})`).join(" · ")}</div>`
      : "";

    // Desk plate + dispatch board: display only, read from the same sorted open list, soonest first.
    const tp = day().split("-");
    $("#m-plate").innerHTML = `<span class="dp-l">The Desk</span><span class="dp-d">${esc(MONL[+tp[1] - 1] || "")} ${+tp[2]}, ${tp[0]}</span><span class="dp-r">${open.length} open · ${open.filter((m) => m.due).length} dated</span>`;
    const db = $("#m-dispatch"); db.innerHTML = "";
    const dated = open.filter((m) => m.due);
    if (!open.length) db.append(h("div.h-none", null, h("p", null, "Nothing open. A bill, an answer you owe or something you're waiting on: log it in one line and it lights a box in the wall."), h("button.btn", { type: "button", onclick: () => { $("#t-add").click(); requestAnimationFrame(() => PK.reveal ? PK.reveal($("#h-log")) : $("#h-log").scrollIntoView()); } }, "Log an item")));
    else if (!dated.length) db.append(h("p.empty", null, "Nothing open has a date. Give one a date and it shows here."));
    dated.slice(0, 6).forEach((m) => {
      const n = daysTo(m.due);
      db.append(h("div.drow", null,
        stampEl(m.due),
        h("span.dmain", null, h("b", null, m.from), " · ", m.about,
          h("div.meta", null, [KINDS[m.kind] || "", boxName(m.box)].filter(Boolean).join(" · "))),
        h("span.damt", null, m.amount ? money(+m.amount) : ""),
        h("span" + (n < 0 ? ".dwhen.late" : n <= 3 ? ".dwhen.soon" : ".dwhen"), null, when(n))
      ));
    });

    for (const k of Object.keys(KINDS)) {
      const l = $("#l-" + k); l.innerHTML = "";
      const its = open.filter((m) => m.kind === k);
      if (!its.length) l.append(h("li.empty", null, "Nothing here."));
      its.forEach((m) => l.append(itemEl(m, all)));
    }

    const reply = open.filter((m) => m.kind === "reply"), late = reply.filter((m) => m.due && daysTo(m.due) < 0);
    $("#m-reply").textContent = reply.length;
    $("#m-reply-s").textContent = late.length ? `${late.length} overdue` : reply.length ? "none late" : "Zero replies pending.";

    const bills = open.filter((m) => m.kind === "pay" && m.due && daysTo(m.due) <= 7), tot = bills.reduce((a, m) => a + (+m.amount || 0), 0);
    $("#m-pay").textContent = money(tot, 0);
    $("#m-pay-s").textContent = bills.length ? `${bills.length} bill(s) due` : "None due this week.";

    const wait = open.filter((m) => m.kind === "wait");
    $("#m-wait").textContent = wait.length;
    $("#m-wait-s").textContent = wait.length ? `oldest ${wait.map((m) => (m.at || "").slice(0, 10)).sort()[0]}` : "Nobody owes a reply.";

    const done = all.filter((m) => m.done).sort((a, b) => String(b.done).localeCompare(String(a.done)));
    const dl = $("#l-done"); dl.innerHTML = "";
    if (!done.length) dl.append(h("li.empty", null, "Nothing archived yet."));
    done.slice(0, 100).forEach((m) => dl.append(h("li", null, stampEl(m.done), h("span.dmain", null, `${m.from} · ${m.about}`, h("div.meta", null, (m.paidLogged ? "paid " : "done ") + m.done)), h("span.acts", null,
      h("button.btn.quiet.small", { type: "button", title: "Back on the board", onclick: () => { S.set("mail", S.list("mail").map((x) => { if (!x || x.id !== m.id) return x; const y = { ...x }; delete y.done; return y; })); paint(); toast(`Back on the wall: ${m.from}.`); } }, "Reopen"),
      h("button.btn.quiet.small",{type:"button",onclick:()=>{if(window.HermesReplyDesk)HermesReplyDesk.open(m.id,()=>HermesReplyCore.readRows(localStorage));}},"Prepare reply")))));
  }

  $("#m-form").addEventListener("submit", (e) => {
    e.preventDefault(); const f = e.target;
    if (!f.from.value.trim()) return need(f.from, "Who is it from?");
    if (!f.about.value.trim()) return need(f.about, "One line on what it is");
    const same = S.list("mail").find((m) => !m.done && m.from === f.from.value.trim() && m.about === f.about.value.trim() && (m.due || "") === f.due.value);
    if (same) return need(f.about, "That item is already on the board");   // a double tap no longer counts one bill twice (Muse, 12 Dec 2026)
    const kind = f.kind.value || "pay";
    const rec = S.add("mail", { from: f.from.value.trim(), about: f.about.value.trim(), kind, due: f.due.value, amount: kind === "pay" && f.amount.value ? +f.amount.value : null, box: f.box.value });
    f.from.value = f.about.value = f.amount.value = f.due.value = "";
    paint();
    /* the room shows it at once, lit in the wall with Undo on the gold card (room.js); without the room, a toast carries the Undo */
    const said = { id: rec.id, shown: false }; dispatchEvent(new CustomEvent("hermes:saved", { detail: said }));
    if (!said.shown) toast(`On the wall: ${rec.from}.`, 9000, () => removeQuiet(rec.id));
  });
  function removeQuiet(id) { S.remove("mail", id); if (window.PB) PB.deadlines.unpublish("hermes", id); paint(); }
  /* the amount only matters for a bill: it shows when "A bill to pay" is picked */
  const amtBox = $("#m-form .h-amt"), kindNow = () => $("#m-form").kind.value;
  const showAmt = () => { amtBox.hidden = kindNow() !== "pay"; };
  $("#m-form").addEventListener("change", (e) => { if (e.target.name === "kind") showAmt(); }); showAmt();

  $("#hc-form").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!$("#hc-sender").value.trim() && !$("#hc-subj").value.trim()) return need($("#hc-sender"), "Paste a sender or a subject line to screen");
    const res = classifyMessage($("#hc-sender").value, $("#hc-subj").value);
    const cls = res.score >= 50 ? "risk-high" : res.score >= 25 ? "risk-med" : "risk-low";
    $("#hc-out").innerHTML = `<div class="bill ${cls}"><div class="bill-when">${esc(res.verdict)} (risk ${res.score} of 100)</div>
      ${res.signals.map((s) => `<div class="stat-s">&bull; ${esc(s)}</div>`).join("") || '<div class="stat-s">Nothing here matched a known trick. Still open the company&rsquo;s site yourself rather than a link in the message.</div>'}
      ${res.matchedLures.length ? `<div class="stat-s" style="margin-top:4px"><b>Scams like this:</b> ${res.matchedLures.map((l) => esc(l.biller + ": " + l.tell)).join(" | ")}</div>` : ""}
      ${(() => {
        const raw = String($("#hc-sender").value || "").trim().toLowerCase();
        const m = raw.match(/@([a-z0-9.-]+\.[a-z]{2,})/) || raw.match(/^([a-z0-9.-]+\.[a-z]{2,})$/);
        const dom = m ? m[1] : "";
        const bs = window.BILLERS || [];
        if (!dom || !bs.length) return "";
        const hit = bs.find((b) => (b.d || []).some((d) => dom === d.toLowerCase() || dom.endsWith("." + d.toLowerCase())));
        if (hit) return `<div class="stat-s" style="margin-top:6px"><span class="pill">${esc(hit.b)}&rsquo;s real address</span> Their fraud line: <b>${esc(hit.fp || hit.ph || "see card back")}</b></div>`;
        const spoof = bs.find((b) => { const sl = String(b.b || "").toLowerCase().split(/[ (/]/)[0].replace(/[^a-z0-9]/g, ""); return sl.length >= 4 && dom.includes(sl); });
        if (spoof) return `<div class="stat-s" style="margin-top:6px"><span class="pill over">A look-alike address</span> "${esc(dom)}" is not ${esc(spoof.b)}&rsquo;s (official: ${esc((spoof.d || []).join(", "))}). Call ${esc(spoof.fp || spoof.ph || "number on card")}.</div>`;
        return `<div class="stat-s" style="margin-top:6px">"${esc(dom)}" isn&rsquo;t one of the ${bs.length} billers whose real addresses are kept here.</div>`;
      })()}
    </div>`;
  });
  $("#hc-bench").onclick = runSelfTest80;

  $("#export").onclick = () => download(`hermes_${day()}.json`, S.dump());
  $("#import").onclick = async () => { const f = await pickFile(); if (!f) return; try { S.load(JSON.parse(await f.text())); toast("Imported"); paint(); } catch (e) { toast(e.message); } };

  /* for the painted post room (room.js, 22 Dec 2026): the open items, what each is, and the same actions as the board */
  window.HERMES = {
    open: () => S.list("mail").filter((m) => !m.done).sort((a, b) => (a.due || "9").localeCompare(b.due || "9")),
    all: () => S.list("mail"), KINDS, daysTo, when, niceDate, boxName, jumpOf: (m) => jumpOf(m, S.list("mail")), billBaseline,
    done: (m, quiet) => markDone(m, quiet), pay: (m, quiet) => sendPaidToBus(m, quiet), undoAdd: removeQuiet,
    reply: (m) => { if (!window.HermesReplyDesk) return toast("Reply desk unavailable."); HermesReplyDesk.open(m.id, () => HermesReplyCore.readRows(localStorage)); },
  };
  tabs(app);
  paint();
})();
