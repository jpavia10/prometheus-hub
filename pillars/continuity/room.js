/* Continuity's room (22 Dec 2026, docs/architecture/PLACE.md): the vault's own card sits right under the painting, so the passphrase is
   typed while the beams are in view. This file only moves the page's existing pieces about, stocks the shelves and tells the scene when
   a passphrase is being tried. The vault itself (locking, unlocking, sealing, copies, import, the guards) is app.js and
   vault-storage.js, with only its words changed; every button here is that code's own button, or presses it. The one thing this file does
   with the words in the box is add a heading to them when a shelf item is tapped; it keeps, counts and shows nothing about them. */
(function () {
  "use strict";
  const PK = window.PK, X = window.CONTINUITY_SCENE; if (!PK || !PK.place || !X) return;
  const { h, toast } = PK, $ = (s, r) => (r || document).querySelector(s), embed = document.documentElement.classList.contains("is-embed");
  const now = $("[data-place-now]"), banner = $("#co-vstate"), card = banner && banner.closest(".glass"), form = $("#co-unlock-form"), pass = $("#co-pass"), box = $("#co-plain"), editor = $("#co-editor"), lock = $("#co-btn-lock"), seal = $("#co-btn-seal"), meter = $("#co-meter"), envelope = $("#co-envelope");
  if (!now || !card || !form || !box) return;
  const state = () => banner.dataset.state || "empty";

  /* ---------- the card: what it says and what comes first depend on whether there is a vault and whether it is open ---------- */
  const SAY = {
    sealed: ["Sealed on this device", "Open the vault", "Passphrase", ""],
    open: ["Open, on this page only", "It’s open", "Passphrase to seal it with, the same one or a new one", "At least 8 characters"],
    empty: ["Nothing is sealed yet", "Write it down, then lock it", "Choose a passphrase", "At least 8 characters"],
  };
  const kicker = h("p.place-kicker"), title = card.querySelector("h2"), swap = h("div.co-swap", null, h("h3", null, "Copies, and starting over"), h("p", null, "To bring in a copy, type that copy’s passphrase at the top first. To seal something new in place of this, type the current one. What it replaces is kept, still locked, until the next change."));
  const label = pass.closest("label"), eye = h("button.co-eye", { type: "button", "aria-pressed": "false", onclick: () => show(pass.type === "password") }, "Show");
  const unlock = $("#co-btn-unlock"), start = h("button", { type: "button", onclick: () => ask(ASK[0]) }, "Start with the first day");
  function show(on) { pass.type = on ? "text" : "password"; eye.textContent = on ? "Hide" : "Show"; eye.setAttribute("aria-pressed", String(on)); }
  if (!embed) {
    card.classList.remove("glass", "span-7"); card.classList.add("place-card", "co-door"); title.classList.add("place-title"); banner.classList.add("place-sub"); banner.classList.remove("vault-banner"); now.append(card); card.prepend(kicker);
    banner.after(lock, start); editor.removeAttribute("style"); envelope.removeAttribute("style"); seal.parentNode.removeAttribute("style"); seal.parentNode.classList.add("co-acts");
    label.classList.add("co-passlabel"); label.after(eye); const bl = editor.querySelector("label"); if (bl) bl.classList.add("co-boxlabel"); form.append(meter); editor.prepend(swap); editor.append(envelope);
  }
  let shown = "";
  function arrange() {
    const s = state(); if (s === shown || embed) return; const held = card.contains(document.activeElement) ? document.activeElement : null; shown = s; card.dataset.state = s; document.body.dataset.vault = s;
    const [k, t, l, ph] = SAY[s]; pass.placeholder = ph; kicker.textContent = k; title.textContent = t; if (label.firstChild && label.firstChild.nodeType === 3) label.firstChild.nodeValue = l; show(false); swap.hidden = s !== "sealed";
    /* one gold button for where things stand: start, unlock, or seal it again */
    start.className = s === "empty" ? "place-go co-start" : "co-off"; unlock.className = s === "sealed" ? "place-go" : "co-off"; lock.className = s === "open" ? "place-also co-lock" : "co-off"; seal.className = s === "open" ? "place-go" : s === "empty" ? "co-gold" : "co-plainbtn";
    if (s === "sealed") editor.before(form); else box.after(form);      // beside the words while they are being written, on its own while they are locked away
    if (held && held !== document.activeElement && held.isConnected && s !== "open") held.focus({ preventScroll: true });
    X.trying(false);
  }
  new MutationObserver(arrange).observe(banner, { attributes: true, attributeFilter: ["data-state"] }); arrange();

  /* while a passphrase is being tried the beams tremble; a wrong one jolts them */
  form.addEventListener("submit", () => { show(false); if (state() === "sealed") { X.trying(true); setTimeout(() => X.trying(false), 9000); } });
  new MutationObserver(() => { if (pass.getAttribute("aria-invalid") === "true") X.wrong(); }).observe(pass, { attributes: true, attributeFilter: ["aria-invalid"] });
  /* Enter does what the gold button beside it does: with the vault open or not made yet that is "Seal it" (it used to open the sealed copy again, over unsaved words) */
  pass.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing && state() !== "sealed") { e.preventDefault(); seal.click(); } });
  addEventListener("pagehide", () => show(false)); document.addEventListener("visibilitychange", () => { if (document.hidden) show(false); });

  const bring = (el, block) => { try { el.scrollIntoView({ block: block || "center" }); } catch (_) { el.scrollIntoView(); } };
  window.CONTINUITY_ROOM = { enter() { const el = state() === "sealed" ? pass : box; bring(el); el.focus({ preventScroll: true }); }, lock() { lock.click(); } };

  /* ---------- the desk: the rest of the page's tools, in the order someone would want them ---------- */
  const vaultPane = $("#co-pane-vault"), sheet = vaultPane && vaultPane.querySelector(".glass"), ice = $("#co-ice-v2"), deck = $(".pk-cockpit-deck");
  if (sheet) { sheet.classList.remove("span-5", "lit"); sheet.classList.add("span-6"); }
  if (ice && vaultPane) { ice.removeAttribute("style"); ice.classList.add("span-6"); vaultPane.append(ice); }
  if (deck && vaultPane) { const k = deck.querySelector(".pk-cp-kicker"), l = deck.querySelector(".pk-cp-live"), n = deck.querySelector(".pk-cp-row .pk-cp-lbl"); if (k) k.textContent = "How long should a passphrase be?"; if (l) l.remove(); if (n) n.textContent = "Random words"; const d = h("details.glass.span-12.co-long", null, h("summary", null, "How long should a passphrase be?"), h("p.sub", null, "Six or more words picked at random are hard to guess and easy to write down. Slide to see how much each word adds. Never type your real one into a checker.")); d.append(deck); vaultPane.append(d); d.addEventListener("toggle", () => dispatchEvent(new Event("resize"))); }
  const list = $("#co-pane-checklist"), ringHome = h("div.glass.span-12.co-ringbox", null, h("h2", null, "How much is written down"), h("p.sub", null, "Shown only while the vault is open."), h("div.co-ring")); if (list) list.append(ringHome);
  window.CONTINUITY_STAGE_MOUNT = (o) => PK.inset(ringHome.querySelector(".co-ring"), o);

  /* ---------- the shelves ---------- */
  const TILE = { day: 0, help: 1, papers: 2, house: 3, bills: 4, phones: 5, cars: 6, children: 7, animals: 8, letter: 9, court: 10, lost: 11, book: 12, desk: 13 };
  let sheetPic = null; const pictures = () => sheetPic || (sheetPic = new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = "shelf.webp"; }));
  const tile = (k) => ({ sig: "t" + k, draw: (g, w, ht) => { g.fillStyle = "#101c26"; g.fillRect(0, 0, w, ht); pictures().then((p) => { if (p) { const n = TILE[k]; g.drawImage(p, (n % 7) * 300, Math.floor(n / 7) * 300, 300, 300, 0, 0, w, ht); } }); } });

  /* questions to answer, not answers: general headings anyone would want, nothing about this family */
  const ASK = [
    ["day", "The first day", "Who to call, in order", ["Who to call first, and their numbers", "Who should be with the children", "What can wait until next week"]],
    ["papers", "Where the papers are", "Will, deeds, certificates", ["The will or trust, and who has the signed one", "Birth and marriage certificates, passports", "The deed, the car titles, the tax returns", "The insurance policies"]],
    ["help", "People who can help", "Lawyer, accountant, agent", ["Lawyer", "Accountant", "Insurance agent", "Work: who to tell, and who handles benefits"]],
    ["bills", "What has to be paid", "And what pays itself", ["Bills that pay themselves, and from which account", "Bills someone has to pay by hand, and when", "Money that comes in", "What to cancel"]],
    ["house", "How the house works", "Shutoffs, keys, who fixes what", ["Where the water, gas and power shut off", "Keys, alarm, garage", "What needs doing each season", "Who to call when something breaks"]],
    ["children", "The children", "Their people, school, days", ["Who should look after them", "School, doctor, medicines", "What a normal day looks like", "What helps when they are upset"]],
    ["phones", "Phones and accounts", "How to get in", ["Where the way into the phone and computer is kept", "The password manager, and its emergency kit", "Photos: where they are and how to save them"]],
    ["cars", "The cars", "Titles, keys, loans", ["Titles, keys and spare keys", "Insurance and loans", "What each one needs next"]],
    ["animals", "The animals", "Food, vet, who takes them", ["Vet, and any medicine", "What they eat, and when", "Who would take them"]],
    ["letter", "What I want you to know", "The part no form asks for", ["To each of you, in my own words"]],
  ];
  function ask(a) {
    if (state() === "sealed") { bring(pass); pass.focus({ preventScroll: true }); toast("Open the vault first, then tap this again to add it."); return; }
    const head = a[1].toUpperCase(), at = box.value.indexOf(head); let from;
    if (at < 0) { const keep = box.value.replace(/\s+$/, ""), add = head + "\n" + a[3].map((q) => q + ":\n").join(""); box.value = (keep ? keep + "\n\n" : "") + add; box.dispatchEvent(new Event("input", { bubbles: true })); from = box.value.length - add.length + head.length + 1 + a[3][0].length + 1; } else from = at + head.length;
    bring(box, "start"); scrollBy(0, -86); box.focus({ preventScroll: true }); box.setSelectionRange(from, from); const lines = box.value.slice(0, from).split("\n").length; box.scrollTop = Math.max(0, (lines - 3) * 22);
    if (at < 0) toast("Added to the box. It isn’t kept until you seal it.");
  }

  /* what each company does: a steel plate with its initial; a gold seal once it is marked set up */
  const PICKS = [[1, "Google", "Name who gets your photos and mail"], [2, "Apple", "Give someone an access key"], [3, "Microsoft", "Give someone a code for your files"], [5, "Facebook", "Pick who looks after your page"], [12, "1Password", "Print the emergency kit"], [11, "Bitwarden", "Set up emergency access"], [20, "Fidelity", "Name who gets the investments"], [15, "Chase", "Name who gets the money"], [24, "American Express", "Note who else is on the card"]];
  function plate(g, w, ht, letter, done) {
    const b = g.createLinearGradient(0, 0, w * 0.7, ht); b.addColorStop(0, "#33424d"); b.addColorStop(0.42, "#16212a"); b.addColorStop(1, "#080d12"); g.fillStyle = b; g.fillRect(0, 0, w, ht); const r = PK.ink.rand(letter.charCodeAt(0) * 91 + letter.length);
    g.save(); g.globalCompositeOperation = "screen"; const s = g.createLinearGradient(0, 0, w * 0.8, ht * 0.75); s.addColorStop(0, "rgba(170,205,214,.34)"); s.addColorStop(1, "rgba(120,130,170,0)"); g.fillStyle = s; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 0.36, 0); g.lineTo(w * 0.98, ht); g.lineTo(w * 0.3, ht); g.closePath(); g.fill(); g.restore();
    const cx = w / 2, cy = ht * 0.5, R = w * 0.32; g.save(); g.shadowColor = "rgba(0,0,0,.75)"; g.shadowBlur = 22; g.shadowOffsetY = 12; const m = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R); m.addColorStop(0, "#7c8a94"); m.addColorStop(0.45, "#3a464f"); m.addColorStop(1, "#1a232a"); g.fillStyle = m; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.restore();
    const n = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R); n.addColorStop(0, "#202a31"); n.addColorStop(1, "#4a5862"); g.fillStyle = n; g.beginPath(); g.arc(cx, cy, R * 0.86, 0, 7); g.fill(); const f = g.createLinearGradient(cx, cy - R, cx, cy + R); f.addColorStop(0, "#52616b"); f.addColorStop(1, "#27323a"); g.fillStyle = f; g.beginPath(); g.arc(cx, cy, R * 0.82, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(cx, cy, R * 0.82, 0, 7); g.clip(); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? "255,255,255" : "0,0,0"},${0.02 + r() * 0.04})`; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, r() * R * 0.8, r() * 6.3, r() * 6.3 + 1.6); g.stroke(); } g.restore();
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.52; g.fillStyle = "#10171c"; g.beginPath(); g.arc(cx + Math.cos(a) * R * 0.92, cy + Math.sin(a) * R * 0.92, R * 0.045, 0, 7); g.fill(); }
    g.font = `400 ${Math.round(R * 1.02)}px Georgia, "Noto Serif", serif`; g.textAlign = "center"; g.textBaseline = "alphabetic"; const ty = cy + R * 0.35; g.fillStyle = "rgba(255,255,255,.22)"; g.fillText(letter, cx + 1, ty + 2.5); g.fillStyle = done ? "#f4d494" : "#0d1419"; g.fillText(letter, cx, ty);
    if (done) { g.strokeStyle = "#f4d494"; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, R * 0.92, 0, 7); g.stroke(); }
  }
  function openAccount(n) { const r = (window.CONTINUITY_POLICIES || []).find((x) => x.n === n), q = $("#co-aq"); tab("accounts"); if (q) { q.value = r ? r.service.split(" (")[0] : ""; q.dispatchEvent(new Event("input")); } bring($("#co-pane-accounts"), "start"); scrollBy(0, -118); }
  function tab(k) { const b = document.querySelector(`#app .tab[data-tab="${k}"]`); if (b && b.getAttribute("aria-selected") !== "true") b.click(); }

  const READ = { "r7-ahcd": ["letter", "Say what care you’d want", "California’s health care directive"], "r7-benef": ["bills", "Who gets each account", "The form that beats a will"], "co-small": ["desk", "Skip probate, if it’s small", "California’s limits and steps"], "r6-probate": ["court", "The court’s forms", "Kern County, small estates"], "r5-tod": ["house", "Pass on a house by deed", "How Kern records one"], "r11-lost-money": ["lost", "Find lost money", "Old insurance, pensions, refunds"], "r11-password-emergency": ["phones", "Let someone into your passwords", "Emergency access, app by app"] };
  function shelves() {
    const done = PK.store("continuity").get("legacySetup", {}) || {}, have = new Map((window.CONTINUITY_POLICIES || []).map((r) => [r.n, r]));
    const refs = Object.entries(READ).map(([id, [t, a, b]]) => ({ id, title: a, sub: b, art: tile(t), open: () => { const el = document.getElementById(id); if (!el) return; if (id === "co-small") tab("accounts"); PK.reveal(el); bring(el, "start"); scrollBy(0, -70); } })).filter((i) => document.getElementById(i.id));
    return [
      { id: "ask", title: "What they’d ask you", note: "Tap one and its questions go in the box, ready to answer", shape: "square", items: ASK.map((a) => ({ id: a[0], title: a[1], sub: a[2], art: tile(a[0]), open: () => ask(a) })) },
      { id: "easy", title: "Set these up while it’s easy", note: "What each company does when someone dies, and what to turn on now", shape: "square", items: [...PICKS.filter(([n]) => have.has(n)).map(([n, t, s]) => ({ id: "p" + n, title: t, sub: s, tag: done[n] ? "Set up" : null, art: { sig: "p" + n + !!done[n], draw: (g, w, ht) => plate(g, w, ht, t[0], !!done[n]) }, open: () => openAccount(n) })), { id: "all", title: "All the others", sub: "Banks, brokers, passwords, social", art: { sig: "all", draw: (g, w, ht) => plate(g, w, ht, "+", false) }, open: () => openAccount(-1) }] },
      { id: "refs", title: "Better read early", note: "Every line shows the page it came from", shape: "square", items: refs },
    ];
  }
  const PL = PK.place({ scene: X, shelves, desk: { title: "The rest of the binder", note: "Printouts, the list of where things are, and what each company does" } });
  addEventListener("pk:refs", () => { clearTimeout(shelves.t); shelves.t = setTimeout(() => PL.refresh(), 120); });
  document.addEventListener("DOMContentLoaded", () => PL.refresh());
  window.__continuityRoom = { scene: PL.scene, shelves };
})();
