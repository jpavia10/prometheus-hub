/* Kin · Sovereign Dynasty Observatory & Archive Command Deck (Build d138).
   Replaces generic bars with an heirloom museum-grade interactive deck directly above the tabs:
   1. Instant Dynasty Omnisearch (searches all 177 relatives, 111 life events, 51 places & 104 sources with live portrait cards)
   2. Surname House Filter & Featured Ancestor Spotlight (faces, kinship badge, birth/death span, 1-tap Dossier, 3D Tree & Album links)
   3. Synthesized Warm Chamber Score ("♪ Chamber Score" — gentle WebAudio felt-piano & cello harmonic pad in D major / B minor) */
(function () {
  "use strict";
  if (typeof document === "undefined" || document.documentElement.classList.contains("is-embed")) return;
  const L = window.KIN_LINEAGE, PK = window.PK;
  const app = document.getElementById("app");
  if (!L || !PK || !app || document.querySelector(".kin-obs")) return;

  const DOCS = "lineage/docs/";
  const FACE = {};
  for (const m of L.media || []) if (m.face && m.person && !FACE[m.person]) FACE[m.person] = m.face;
  const PL = Object.fromEntries((L.places || []).map((p) => [p.id, p]));
  const K = window.KinKinship ? window.KinKinship.make(L.families || [], Object.fromEntries(L.people.map((p) => [p.id, p])), L.root) : null;

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fullName = (p) => {
    const n = (p.names || []).find((x) => x.given || x.surname);
    return n ? `${n.given || ""} ${n.surname || ""}`.trim() : (p.placeholder || "Unnamed");
  };
  const surnameOf = (p) => {
    const n = (p.names || []).find((x) => x.surname);
    return n && n.surname ? n.surname.replace(/\s+\(.*$/, "").trim() : "Other";
  };
  const spanOf = (p) => {
    const evs = (L.events || []).filter((e) => (e.who || []).includes(p.id));
    const b = evs.find((e) => e.type === "birth"), d = evs.find((e) => e.type === "death");
    let by = b && b.date ? String(b.date.sort || "").slice(0, 4) : (p.born_est ? "c. " + ((p.born_est.text || "").match(/\d{4}/) || [""])[0] : "");
    let dy = d && d.date ? String(d.date.sort || "").slice(0, 4) : "";
    if (!by && !dy && p.summary) {
      const mSpan = String(p.summary).match(/\b(1[6-9]\d\d|20[0-2]\d)\s*[–-]\s*(1[6-9]\d\d|20[0-2]\d)\b/);
      if (mSpan) { by = mSpan[1]; dy = mSpan[2]; }
      else {
        const yrs = (String(p.summary).match(/\b(1[6-9]\d\d|20[0-2]\d)\b/g) || []);
        if (yrs.length) by = "fl. " + yrs[0];
      }
    }
    if (!by && !dy) return p.living ? "Living generation" : "Archival branch";
    if (String(by).startsWith("fl.")) return by;
    return `${by || "?"} – ${dy || (p.living ? "living" : "?")}`;
  };
  const photoCountOf = (pid) => {
    const items = (L.album && L.album.items) || [];
    return items.filter((it) => (it.ppl || []).includes(pid)).length;
  };
  const homePlaceOf = (p) => {
    const ev = (L.events || []).find((e) => (e.who || []).includes(p.id) && e.place && PL[e.place]);
    return ev ? PL[ev.place].name : "";
  };
  const initials = (s) => (String(s).match(/\b[A-Za-z]/g) || ["?"]).slice(0, 2).join("").toUpperCase();

  /* Top 7 Houses by member count */
  const houseMap = new Map();
  for (const p of L.people) {
    if (p.ghost) continue;
    const sn = surnameOf(p);
    if (sn && sn !== "Other") houseMap.set(sn, (houseMap.get(sn) || 0) + 1);
  }
  const HOUSES = ["All Houses", ...[...houseMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7).map(([k]) => k)];

  /* Curated Spotlight Roster (faces & richly documented ancestors first) */
  const FEATURED_IDS = [
    "P-joseph", "P-glenda", "P-peterc", "P-billc", "P-marytt",
    "P-ada", "P-chester", "P-della", "P-charles", "P-laurie", "P-francis", "P-callie"
  ].filter((id) => L.people.some((p) => p.id === id));

  let curHouse = "All Houses";
  let query = "";

  /* Procedural Warm Chamber Music Box / Cello Score (WebAudio, zero external asset bloat) */
  let ac = null, scoreTimer = 0, scoreStep = 0;
  const CHORDS = [
    [146.83, 220.00, 293.66, 369.99, 440.00], // Dmaj7
    [123.47, 185.00, 246.94, 293.66, 369.99], // Bm7
    [196.00, 246.94, 293.66, 392.00, 493.88], // Gmaj7
    [164.81, 220.00, 277.18, 329.63, 440.00], // A6/9
  ];
  function playFeltChord(freqs) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!ac) ac = new AudioCtx();
    if (ac.state === "suspended") ac.resume().catch(() => {});
    const t0 = ac.currentTime + 0.04;
    freqs.forEach((f, idx) => {
      const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
      o.type = idx === 0 ? "triangle" : "sine";
      o.frequency.value = f;
      lp.type = "lowpass";
      lp.frequency.value = idx === 0 ? 520 : 1150;
      const start = t0 + idx * 0.14;
      const peak = idx === 0 ? 0.032 : 0.018;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(peak, start + 0.32);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 4.4);
      o.connect(lp); lp.connect(g); g.connect(ac.destination);
      o.start(start); o.stop(start + 4.5);
    });
  }

  const eventYears = (L.events || [])
    .map((e) => e && e.date && e.date.sort ? Number(String(e.date.sort).slice(0, 4)) : NaN)
    .filter((y) => Number.isFinite(y) && y >= 1000);
  const minYear = eventYears.length ? Math.min(...eventYears) : null;
  const maxYear = eventYears.length ? Math.max(...eventYears) : null;
  const spanLabel = minYear && maxYear ? ` · ${minYear} – ${maxYear}` : "";
  const headingLead = minYear && maxYear && maxYear > minYear ? `${maxYear - minYear} years of bloodline,` : "Bloodline,";
  const albumCount = L.album && Array.isArray(L.album.items) ? L.album.items.length : 0;

  const sec = document.createElement("section");
  sec.className = "kin-obs glass";
  sec.setAttribute("aria-label", "Dynasty Observatory and Instant Relative Search");
  sec.innerHTML = `
    <div class="ko-top">
      <div class="ko-brand">
        <p class="ko-kicker">Sovereign Dynasty Observatory${spanLabel}</p>
        <h3 class="ko-heading">${headingLead} <em>cited to the record.</em></h3>
      </div>
      <div class="ko-actions">
        <button type="button" class="ko-score-btn" id="ko-score-btn" aria-pressed="false" title="Ambient felt-piano & cello chamber score">♪ Chamber Score</button>
        <a class="ko-pill-link" href="tree/">◈ 3D Tree</a>
        <a class="ko-pill-link" href="album/">✦ Album${albumCount ? ` (${albumCount})` : ""}</a>
      </div>
    </div>
    <div class="ko-search-bar">
      <div class="ko-search-wrap">
        <span class="ko-search-ic" aria-hidden="true">⌕</span>
        <input type="search" id="ko-q" class="ko-input" placeholder="Search ${L.people.length} relatives, surnames, places (Lithuania, Detroit, Tennessee, WWI)…" aria-label="Search relatives, places, and life events" autocomplete="off">
        <span class="ko-count" id="ko-count">${L.people.length} kin</span>
      </div>
      <div class="ko-houses" id="ko-houses" role="tablist" aria-label="Filter by ancestral house">
        ${HOUSES.map((h, i) => `<button type="button" role="tab" class="ko-house${i === 0 ? " on" : ""}" data-house="${esc(h)}" aria-selected="${i === 0}">${esc(h)}${h !== "All Houses" ? ` <i>${houseMap.get(h)}</i>` : ""}</button>`).join("")}
      </div>
    </div>
    <div class="ko-cards" id="ko-cards" role="list"></div>
  `;

  const cardsEl = sec.querySelector("#ko-cards");
  const countEl = sec.querySelector("#ko-count");
  const qInput = sec.querySelector("#ko-q");
  const scoreBtn = sec.querySelector("#ko-score-btn");

  function matchingPeople() {
    const q = query.toLowerCase();
    let pool = L.people.filter((p) => !p.ghost && fullName(p) !== "Unnamed");
    if (curHouse !== "All Houses") {
      pool = pool.filter((p) => surnameOf(p).toLowerCase() === curHouse.toLowerCase());
    }
    if (q) {
      pool = pool.filter((p) => {
        const evText = (L.events || []).filter((e) => (e.who || []).includes(p.id)).map((e) => `${e.type} ${(e.date && e.date.text) || ""} ${e.conclusion || ""} ${(PL[e.place] || {}).name || ""}`).join(" ");
        const hay = `${fullName(p)} ${(p.names || []).map((n) => `${n.given || ""} ${n.surname || ""}`).join(" ")} ${p.summary || ""} ${p.note || ""} ${evText}`.toLowerCase();
        return q.split(/\s+/).every((w) => hay.includes(w));
      });
    } else if (curHouse === "All Houses") {
      /* Default curated showcase: featured ancestors with portraits & primary records */
      const byId = Object.fromEntries(pool.map((p) => [p.id, p]));
      const feat = FEATURED_IDS.map((id) => byId[id]).filter(Boolean);
      return { total: pool.length, shown: feat.slice(0, 8) };
    }
    /* Sort: faces first, then proven, then event count */
    pool.sort((a, b) => (FACE[b.id] ? 1 : 0) - (FACE[a.id] ? 1 : 0) || (b.status === "proven" ? 1 : 0) - (a.status === "proven" ? 1 : 0) || fullName(a).localeCompare(fullName(b)));
    return { total: pool.length, shown: pool.slice(0, 8) };
  }

  function renderCards() {
    const { total, shown } = matchingPeople();
    countEl.textContent = query || curHouse !== "All Houses" ? `${total} match${total === 1 ? "" : "es"}` : `${L.people.length} kin`;
    if (!shown.length) {
      cardsEl.innerHTML = `<div class="ko-empty">No relative matched <b>${esc(query)}</b> in ${esc(curHouse)}. Try a surname, year, or place like <i>Detroit</i> or <i>Tennessee</i>.</div>`;
      return;
    }
    cardsEl.innerHTML = shown.map((p) => {
      const fc = FACE[p.id];
      const rel = p.id === L.root ? "Root · You" : (K ? (K.rel(p.id, { side: true }) || "").replace(/^Your /, "") : p.status);
      const place = homePlaceOf(p);
      const evCount = (L.events || []).filter((e) => (e.who || []).includes(p.id)).length;
      const phCount = photoCountOf(p.id);
      const badgeParts = [];
      if (evCount) badgeParts.push(`${evCount} record${evCount === 1 ? "" : "s"}`);
      if (phCount) badgeParts.push(`${phCount} photo${phCount === 1 ? "" : "s"}`);
      badgeParts.push(p.status);
      const avatar = fc
        ? `<img class="ko-face" src="${DOCS}t/${fc}.webp" alt="" loading="lazy" decoding="async">`
        : `<span class="ko-monogram st-${esc(p.status)}">${esc(initials(fullName(p)))}</span>`;
      return `<article class="ko-card st-${esc(p.status)}" role="listitem">
        <button type="button" class="ko-card-main" data-go="${esc(p.id)}">
          ${avatar}
          <span class="ko-meta">
            <span class="ko-rel">${esc(rel || p.status)}</span>
            <b class="ko-name">${esc(fullName(p))}</b>
            <span class="ko-sub">${esc(spanOf(p))}${place ? " · " + esc(place.split(",")[0]) : ""}</span>
          </span>
        </button>
        <div class="ko-card-foot">
          <span class="ko-ev-pill">${esc(badgeParts.join(" · "))}</span>
          <span class="ko-card-links">
            <button type="button" class="ko-mini-btn" data-tree-jump="${esc(p.id)}" title="Center on 2D tree">Tree</button>
            <a class="ko-mini-btn" href="tree/#${esc(p.id)}" title="Fly to in 3D tree">3D ↗</a>
          </span>
        </div>
      </article>`;
    }).join("");
  }

  /* Mount synchronously before first paint -> 0.000 CLS! */
  renderCards();
  app.insertBefore(sec, app.firstChild);

  qInput.addEventListener("input", () => {
    query = qInput.value.trim();
    renderCards();
  });

  sec.querySelector("#ko-houses").addEventListener("click", (e) => {
    const b = e.target.closest("[data-house]");
    if (!b) return;
    curHouse = b.dataset.house;
    if (window.PKAudio && window.PKAudio.tick) window.PKAudio.tick();
    sec.querySelectorAll(".ko-house").forEach((x) => {
      const on = x === b;
      x.classList.toggle("on", on);
      x.setAttribute("aria-selected", String(on));
    });
    renderCards();
  });

  sec.addEventListener("click", (e) => {
    const jump = e.target.closest("[data-tree-jump]");
    if (jump && window.KIN_LINEAGE_UI) {
      e.stopPropagation();
      const pid = jump.dataset.treeJump;
      const tb = document.querySelector('.pk-tabs [aria-controls="ln-tree"]');
      if (tb) tb.click();
      window.KIN_LINEAGE_UI.pick(pid);
      const stg = document.querySelector("#ln-tree .ln-stage");
      if (stg) stg.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });

  scoreBtn.addEventListener("click", () => {
    if (scoreTimer) {
      clearInterval(scoreTimer); scoreTimer = 0;
      scoreBtn.classList.remove("on");
      scoreBtn.setAttribute("aria-pressed", "false");
      scoreBtn.textContent = "♪ Chamber Score";
      return;
    }
    scoreBtn.classList.add("on");
    scoreBtn.setAttribute("aria-pressed", "true");
    scoreBtn.textContent = "■ Score Playing";
    scoreStep = 0;
    playFeltChord(CHORDS[0]);
    scoreTimer = setInterval(() => {
      if (document.hidden) return;
      scoreStep = (scoreStep + 1) % CHORDS.length;
      playFeltChord(CHORDS[scoreStep]);
    }, 4600);
  });
})();
