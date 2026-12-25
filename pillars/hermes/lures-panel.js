/* Hermes phishing-lure panel (Sebastian, 2026-11-10): renders Grok's reset-day lure reference
   (phishing-lures.js — 23 dated, sourced lures) into the page. It was dropped as data and never
   loaded; this completes the wiring. Reference only — Hermes never touches the mailbox. */
(function () {
  "use strict";
  const root = document.getElementById("hermes-lures"); if (!root || !window.PHISHING_LURES) return;
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  root.innerHTML = `<div class="glass lure-log" style="margin-top:14px"><h2>Scams going round</h2>
    <p class="note">Late-2026 scams that borrow real billers' names, each with what gives it away and how to check by hand. Each one names its source.</p>
    ${window.PHISHING_LURES.map((l, i) => `<div class="bill"${i >= 8 ? " hidden data-more" : ""}><div class="bill-when">${esc(l.biller)}${l.published ? " · reported " + esc(l.published) : ""}</div>
    <p style="margin:2px 0">${esc(l.pattern)}</p>
    <p class="stat-s" style="margin:2px 0">Tell: ${esc(l.tell)}</p>
    ${l.test ? `<p class="stat-s" style="margin:2px 0">Check: ${esc(l.test)}</p>` : ""}
    ${l.source ? `<p class="stat-s" style="margin:2px 0">Source: ${l.url ? `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.source)}</a>` : esc(l.source)}</p>` : ""}</div>`).join("")}
    ${window.PHISHING_LURES.length > 8 ? `<button class="btn quiet small" type="button" id="hl-more">Show all ${window.PHISHING_LURES.length}</button>` : ""}</div>`;
  /* 8 first (22 Dec 2026): all 23 ran past five phone screens */
  const more = root.querySelector("#hl-more"); if (more) more.onclick = () => { root.querySelectorAll("[data-more]").forEach((x) => (x.hidden = false)); more.remove(); };
})();
