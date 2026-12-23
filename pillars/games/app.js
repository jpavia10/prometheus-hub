/* Ludus Arcade (Sebastian, 2026-11-13): Joseph's game library from his own words.
   Shipped dataset (games-data.js) is read-only truth; his own backlog additions layer on top
   in this browser (prometheus.games.backlog). The GTA VI date publishes to the deadlines bus.
   Design pass (2026-11-14): marquee countdown, typographic cover cards, warm co-op shelf,
   quote timeline — presentation only; structure, store keys and data flow unchanged. */
(function () {
  "use strict";
  const { $, h, toast, store, download, pickFile, field, G } = PK;
  const S = store("games");
  const app = $("#app");
  const N=window.LudusNotes;
  let backlogWriter;try{backlogWriter=N.writer(localStorage,navigator.locks);}catch(_){}
  const backlogState=()=>backlogWriter?backlogWriter.read():{ok:false,rows:[],error:"Backlog unavailable."};
  let backlogBusy=false;
  async function updateBacklog(snapshot,command,said,undo){if(backlogBusy||!snapshot.ok||!backlogWriter)return false;backlogBusy=true;try{const r=await backlogWriter.apply(snapshot.raw,command);if(!r.ok){toast(r.error);return false;}paintNext();try{window.dispatchEvent(new Event("pk:store"));}catch(_){}toast(said||"Saved.",8000,undo);return true;}finally{backlogBusy=false;}}
  /* Undo (22 Dec 2026): put back exactly the row a change replaced, or take back a row just added, if nothing has touched it since */
  const undoTo=(rowId,before)=>async()=>{const s=backlogState(),now=s.ok&&s.rows.find(x=>x.id===rowId);if(!now)return toast("That has already changed.");await updateBacklog(s,before?{kind:"revert",id:rowId,expectedRow:JSON.stringify(now),row:before}:{kind:"remove",id:rowId,expectedRow:JSON.stringify(now)},before?"Put back.":"Taken back.");};
  const shownTitle=(n)=>N.validRef(n.gameRef)?N.TITLES[n.gameRef]:n.title;
  const freshId=()=>typeof crypto.randomUUID==="function"?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");
  const D = window.GAMES_DATA || { games: [], takes: [], now: {} };
  field({ count: 500, at: [0.8, 0.3], scale: 0.2, glyph: (n) => [...G.ring(Math.round(n * 0.5), 1), ...G.line(Math.round(n * 0.5), -0.7, 0.7, 0.7, -0.7)] });
  const ST = { playing: "Playing", preloaded: "Preloaded", finished: "Finished", dropped: "Dropped", wishlist: "Wishlist", unknown: "In the mix" };
  const hueOf = (t) => { let x = 0; for (const c of String(t)) x = (x * 31 + c.charCodeAt(0)) % 997; return (x * 47) % 360; };
  const mono = (t) => String(t).replace(/[^A-Za-z0-9 ]/g, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "•";
  const artStyle = (g) => `background: linear-gradient(135deg, hsl(${hueOf(g.title)} 62% 36%), hsl(${(hueOf(g.title) + 48) % 360} 68% 15%))`;

  try { if (window.PB) PB.deadlines.publish({ source: "games", ref: "gta-vi", title: "GTA VI — playable on PS5", date: (D.now.countdown || {}).date || "2026-11-18" }); } catch (e) { /* bus is optional */ }

  /* ---- your queue first (22 Dec 2026, second room: your things before the library and the facts) ---- */
  const queueSec = h("section.g-queue", { id: "g-queue", "aria-labelledby": "g-queue-h" }, h("h2", { id: "g-queue-h" }, "Your queue"));
  app.append(queueSec);
  const fold = (title, sub, id) => h("details.place-more.g-fold", id ? { id } : null, h("summary", null, h("b", null, title), sub ? h("span", null, sub) : null));
  const LIB_SHOW = 6, TAKES_SHOW = 4;

  /* ---- countdown marquee ---- */
  const cd = D.now.countdown || { title: "GTA VI", date: "2026-11-18", detail: "" };
  const cdGame = (D.games || []).find((g) => g.title === cd.title) || null;
  const target = new Date(cd.date + "T00:00:00");
  const cdNums = {};
  const cdUnit = (lab) => { const n = h("span.cd-num", null, "––"); cdNums[lab] = n; return h("div.cd-unit", null, n, h("span.cd-lab", null, lab)); };
  const clockEl = h("div.cd-clock", null, cdUnit("Days"), cdUnit("Hrs"), cdUnit("Min"), cdUnit("Sec"));
  const meterFill = h("i", null);
  const meterPct = h("span.cd-meter-pct", null, "");
  /* Once the day has come the marquee says so (22 Dec 2026): it went on reading "the countdown" and "Live countdown" a month after
     the game was out. */
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const outSince = () => `out since ${MON[target.getMonth()]} ${target.getDate()}, ${target.getFullYear()}`;
  let cdTitle = null, cdLive = null, cdMeter = null, countSec = null, cdDetail = null;
  const tickClock = () => {
    const ms = target - new Date();
    if (ms <= 0) {
      clockEl.textContent = "Playable now"; meterFill.style.width = "100%"; meterPct.textContent = "Unlocked"; if (countSec) countSec.classList.add("is-out"); if (cdDetail) cdDetail.textContent = cd.detail;
      if (cdTitle) cdTitle.textContent = `${cd.title}, ${outSince()}`; if (cdLive) cdLive.hidden = true; if (cdMeter) cdMeter.hidden = true;
      return;
    }
    const d = Math.floor(ms / 864e5), hh = Math.floor(ms / 36e5) % 24, mm = Math.floor(ms / 6e4) % 60, ss = Math.floor(ms / 1e3) % 60;
    cdNums.Days.textContent = d; cdNums.Hrs.textContent = String(hh).padStart(2, "0");
    cdNums.Min.textContent = String(mm).padStart(2, "0"); cdNums.Sec.textContent = String(ss).padStart(2, "0");
    const pct = Math.max(0, Math.min(100, (1 - (ms / 864e5) / 365) * 100));
    meterFill.style.width = pct.toFixed(1) + "%";
    meterPct.textContent = `${pct.toFixed(0)}% of the final year already gone`;
  };
  setInterval(tickClock, 1000);
  const ghostTxt = (cd.title.match(/[IVX]+$/) || [mono(cd.title)])[0];
  const nowGames = (D.games || []).filter((g) => g.status === "playing" || g.status === "preloaded");
  const nowCard = (g, extra) =>
    h("div.g-nowcard st-" + g.status, null,
      h("div.g-nowart art-" + g.status, { style: artStyle(g), "aria-hidden": "true" },
        h("span.g-nowmono", null, mono(g.title)),
        (g.platforms || []).length ? h("span.g-nowplat", null, (g.platforms || []).join(" · ")) : null),
      h("div.g-nowbody", null,
        h("b", null, g.title),
        h("span.g-nowmeta", null, `${ST[g.status]}${g.coopDad ? " · with Dad" : ""}${(g.platforms || []).length ? " · " + g.platforms.join(", ") : ""}`),
        extra || null,
        N?.refFor(g.title)?h("button.btn.quiet.small",{type:"button",onclick:()=>LudusTitleDesk.open(N.refFor(g.title))},"Journal"):null));
  /* Round 2 (23 Dec 2026, fresh eyes: the room was 8 screens long): GTA VI, what you're playing, the library and your words fold
     under one line each, so the arcade's tools fit in about two screens; the shelves and the gold button open them (PK.reveal). */
  const gtaFold = fold(cd.title, `${target - new Date() <= 0 ? outSince().replace(/^o/, "O") : "Unlocks " + cd.date}: the day it came, and the facts`, "g-gta-fold");
  const nowFold = fold("Now playing", `${nowGames.length} games you're on right now, each with its journal`, "g-now-fold");
  app.append(gtaFold, nowFold);
  gtaFold.append(
    countSec = h("section.g-count", null,
      h("span.cd-ghost", { "aria-hidden": "true" }, ghostTxt),
      h("div.cd-top", null,
        cdTitle = h("div.cd-title", null, `${cd.title} — the countdown`),
        cdLive = h("span.cd-live", null, h("i.cd-dot", null), "Live countdown")),
      h("div.cd-game", null, cd.title),
      clockEl,
      cdMeter = h("div.cd-meter", null, h("div.meter", null, meterFill), meterPct),
      cdDetail = h("div.cd-detail", null, `${cd.detail} · unlocks ${cd.date}`),
      cdGame ? h("div.cd-badges", null,
        ...(cdGame.platforms || []).map((p) => h("span.chip.cd-badge", null, p)),
        cdGame.status === "preloaded" ? h("span.chip.cd-badge.hot", null, "Preloaded on the console") : null) : null));
  nowFold.append(h("div.g-now", null, ...nowGames.map((g) => nowCard(g))));

  tickClock();

  /* ---- library ---- */
  const libFold = fold("The whole library", `${D.games.length} games: filter, search, open a journal`, "g-lib-fold");
  app.append(libFold);
  const statuses = ["all", ...Object.keys(ST).filter((s) => D.games.some((g) => g.status === s))];
  const platforms = ["all", ...new Set(D.games.flatMap((g) => g.platforms || []))];
  let fStatus = "all", fPlatform = "all", fQ = "", libAll = false;
  const take = (g) => (g.hisTake && !g.takePrivate ? g.hisTake : null);   // a remark you kept to yourself stays inside its journal
  const grid = h("div.g-grid", null);
  const countEl = h("p.g-meta", null, "");
  const chipRow = h("div.g-filters", null,
    ...statuses.map((s) => h("button.btn.quiet.small" + (s === "all" ? ".on" : ""), { type: "button", "data-st": s, onclick: (e) => { fStatus = s; chipRow.querySelectorAll("[data-st]").forEach((b) => b.classList.toggle("on", b.getAttribute("data-st") === s)); paint(); } }, s === "all" ? "All" : ST[s])),
    h("select", { onchange: (e) => { fPlatform = e.target.value; paint(); }, "aria-label": "Platform" },
      ...platforms.map((p) => h("option", { value: p }, p === "all" ? "Any platform" : p))),
    h("input", { type: "search", placeholder: "Search title, take, note…", oninput: (e) => { fQ = e.target.value.toLowerCase(); paint(); }, "aria-label": "Search the library" }));
  libFold.append(chipRow, countEl, grid);
  function paint() {
    const list = D.games.filter((g) =>
      (fStatus === "all" || g.status === fStatus) &&
      (fPlatform === "all" || (g.platforms || []).includes(fPlatform)) &&
      (!fQ || (g.title + " " + (take(g) || "") + " " + (g.note || "")).toLowerCase().includes(fQ)));
    const shown = libAll || fQ || fStatus !== "all" || fPlatform !== "all" ? list : list.slice(0, LIB_SHOW);
    countEl.textContent = shown.length < list.length ? `${shown.length} of ${list.length}` : `${list.length} of ${D.games.length} shown`;
    grid.replaceChildren(...shown.map((g) =>
      h("article.g-tile", null,
        h("div.g-art art-" + g.status, { style: artStyle(g), "data-status": ST[g.status] || g.status },
          h("span.g-art-mono", { "aria-hidden": "true" }, mono(g.title)),
          h("span.g-art-title", null, g.title)),
        h("div.g-body", null,
          h("h3", null, g.title),
          h("div.g-meta", null, `${g.firstMention || ""}${g.lastMention && g.lastMention !== g.firstMention ? " → " + g.lastMention : ""}`),
          take(g) ? h("p.g-take", null, `“${take(g)}”`) : null,
          g.note ? h("p.g-note", null, g.note) : null,
          h("div.g-tags", null,
            h("span.chip.st-" + g.status, null, ST[g.status] || g.status),
            ...(g.platforms || []).map((p) => h("span.chip", null, p)),
            g.coopDad ? h("span.chip.dad", null, "with Dad") : null,
            g.genre ? h("span.chip", null, g.genre) : null),
          N?.refFor(g.title)?h("button.btn.quiet.small",{type:"button",onclick:()=>LudusTitleDesk.open(N.refFor(g.title))},"Open its journal"):null))));
    if (!list.length) grid.append(h("p.empty", null, "Nothing matches. Try fewer filters."));
    if (shown.length < list.length) grid.append(h("button.btn.quiet.g-more", { type: "button", onclick: () => { libAll = true; paint(); } }, `Show all ${list.length} games`));
  }
  paint();

  /* ---- co-op with Dad ---- */
  const coop = D.games.filter((g) => g.coopDad);
  if (coop.length) app.append(fold("Co-op with Dad", coop.map((g) => g.title).join(" and ") + ": your PC, Dad's PS5", "g-coop-fold"));
  if (coop.length) app.querySelector("#g-coop-fold").append(
    h("section.g-coop", null,
      h("p.g-coop-sub", null, "Cross-play: your PC, Dad's PS5, one shared world at a time."),
      h("div.g-now g-coop-grid", null, ...coop.map((g) => nowCard(g, g.note ? h("p.g-coop-note", null, g.note) : null)))));

  /* ---- your words ---- */
  const takes = [...(D.takes || [])].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const takeRow = (t) => h("div.g-take-row", null, h("time", { style: `--th:${hueOf(t.game || t.quote || "")}` }, t.date || ""), h("p", null, `“${t.quote}”`, t.game ? h("span.g-meta", null, ` — ${t.game}`) : null));
  if (takes.length) { const box = h("div.g-takes", null, ...takes.slice(0, TAKES_SHOW).map(takeRow));
    if (takes.length > TAKES_SHOW) box.append(h("button.btn.quiet.g-more", { type: "button", onclick: (e) => { e.target.replaceWith(...takes.slice(TAKES_SHOW).map(takeRow)); } }, `Show ${takes.length - TAKES_SHOW} more`));
    app.append(fold("In your own words", `${takes.length} things you said about games, newest first`, "g-takes-fold")); app.querySelector("#g-takes-fold").append(box); }

  /* ---- next up + personal backlog ---- */
  const nextList = h("ul.g-backlog", null);
  const paintNext=()=>{
    const snapshot=backlogState();const mine=snapshot.rows||[];
    nextList.replaceChildren(...(D.now.nextUp||[]).filter(n=>!(target-new Date()<=0&&/day one/i.test(n.title))).map(n=>h("li",null,h("b",null,n.title),n.note?" · "+n.note:"")));
    if(!snapshot.ok){nextList.append(h("li",null,snapshot.error));return;}
    for(const n of mine.filter(x=>!x.archived))nextList.append(h("li",null,h("b",null,shownTitle(n)),n.note?" · "+n.note:"",n.progress?h("span.g-meta",null," · "+n.progress):null,
      N.validRef(n.gameRef)?h("button.btn.quiet.small",{type:"button",onclick:()=>LudusTitleDesk.open(n.gameRef)},"Journal"):null,
      h("button.btn.quiet.small",{type:"button",disabled:!navigator.locks,onclick:()=>updateBacklog(snapshot,{kind:"archive",id:n.id,expectedRow:JSON.stringify(n)},"Put away.",undoTo(n.id,n))},"Put away")));
    const archived=mine.filter(x=>x.archived);
    if(archived.length)nextList.append(h("li",null,h("details",null,h("summary",null,archived.length+" put away"),...archived.map(n=>h("div",null,shownTitle(n)," ",h("button.btn.quiet.small",{type:"button",onclick:()=>updateBacklog(snapshot,{kind:"restore",id:n.id,expectedRow:JSON.stringify(n)},"Back in your queue.",undoTo(n.id,n))},"Bring back"))))));
  };
  paintNext();queueSec.append(nextList);
  const tIn=h("input",{type:"text",placeholder:"Add a game to your queue…",maxlength:"120","aria-label":"Add a game to your queue"});
  const nIn=h("input",{type:"text",placeholder:"Note (optional)",maxlength:"200","aria-label":"Note (optional)"});
  const nMore=h("details.g-add-more",null,h("summary",null,"Add a note"),nIn);
  queueSec.append(h("form.g-add",{onsubmit:async e=>{e.preventDefault();const title=tIn.value.trim();if(!title)return;const snapshot=backlogState();if(!snapshot.ok)return toast(snapshot.error);const nid=freshId();if(await updateBacklog(snapshot,{kind:"add",id:nid,title,note:nIn.value.trim(),at:new Date().toISOString(),gameRef:null},`Added ${title} to your queue.`,undoTo(nid,null))){tIn.value="";nIn.value="";nMore.open=false;}}},tIn,h("button.btn.small",{type:"submit",disabled:!navigator.locks},"Add"),nMore));
  if(!navigator.locks)queueSec.append(h("p.g-meta",null,"This browser can't save your queue safely, so it's read-only here."));
  window.LudusTitleDesk?.connect(paintNext,backlogWriter);

  /* for the painted arcade (room.js, 22 Dec 2026): the library, what is next, a title's journal */
  window.LUDUS = { games: () => (D.games || []).slice(), nextUp: () => (D.now.nextUp || []).slice(), released: () => target - new Date() <= 0, countdown: () => ({ ...cd }),
    journal: (title) => { const ref = N && N.refFor(title); if (ref && window.LudusTitleDesk) { LudusTitleDesk.open(ref); return true; } return false; }, ST, mono, hueOf };

  /* ---- provenance ---- */
  if (D.meta) app.append(h("p.g-meta.g-source", null, `${D.meta.source} Put together ${D.meta.built}.`));

  $("#export").onclick=()=>{const s=backlogState();if(!s.ok)return toast(s.error);download("ludus-backlog.json",{backlog:s.rows});};
  $("#import").onclick=async()=>{
    try{const f=await pickFile();if(!f)return;const obj=JSON.parse(await f.text());if(!Array.isArray(obj.backlog))throw Error("Expected a backlog list.");const s=backlogState();if(!s.ok)return toast(s.error);if(!confirm("Review import: "+obj.backlog.length+" notes. New identities will be added; conflicting existing notes are refused."))return;await updateBacklog(s,{kind:"import",id:"import",rows:obj.backlog});}
    catch(e){toast(e.message);}
  };

  /* "Where Was I?" Re-Entry Notes + Playable Vector Micro-Game (Orbital Drift) + Live Gamepad Stick-Drift Tester */
  (function mountLudusArcadeAndPad() {
    const RE_KEY = "prometheus.games.reentryV1";
    const rd = () => { try { return JSON.parse(localStorage.getItem(RE_KEY) || "[]") || []; } catch (_) { return []; } };
    const wr = (v) => { try { localStorage.setItem(RE_KEY, JSON.stringify(v)); } catch (_) {} };

    const sec = h("section", { id: "g-arcade-v2" });
    sec.innerHTML = `<h3>Where was I?</h3>
      <p class="stat-s">Before you put a game down, note the quest you're on and any controls you'll forget.</p>
      <form class="g-add" id="g-re-form" style="margin-top:8px">
        <input name="game" required maxlength="80" placeholder="Which game">
        <input name="note" required maxlength="180" placeholder="Your quest, and keys to remember">
        <button class="btn small" type="submit">Save</button>
      </form>
      <div id="g-re-list" style="margin-top:8px;display:grid;gap:6px"></div>
      <div style="margin-top:12px;display:grid;gap:8px">
        <div class="row-actions" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <b>A one-minute game: dodge the rocks (← / → or tap either side)</b>
          <span class="row-actions"><span class="pill" id="ga-score">Score: 0</span><button type="button" class="btn quiet small" id="ga-play">Play</button><button type="button" class="btn quiet small" id="ga-pad">Check my controller</button></span>
        </div>
        <canvas id="ga-cv" width="560" height="170" style="width:100%;max-width:560px;height:150px;background:#070a12;border-radius:10px;border:1px solid rgba(255,255,255,.12)"></canvas>
        <div id="ga-pad-out" class="stat-s"></div>
      </div>`;
    const more = fold("Play and check", "Where you left off, a one-minute game, a controller check", "g-more"); more.append(sec); app.append(more);

    function renderRe() {
      const list = rd();
      sec.querySelector("#g-re-list").innerHTML = list.map((r, i) =>
        `<div class="kv"><span><b>${r.game}</b> — <span class="stat-s">${r.note}</span></span><button type="button" class="btn quiet small" data-rdel="${i}">×</button></div>`
      ).join("");
      sec.querySelectorAll("[data-rdel]").forEach((b) => { b.onclick = () => { const n = rd(); n.splice(+b.dataset.rdel, 1); wr(n); renderRe(); }; });
    }
    sec.querySelector("#g-re-form").onsubmit = (e) => {
      e.preventDefault(); const f = e.target, n = rd();
      n.unshift({ game: f.game.value.trim(), note: f.note.value.trim(), at: new Date().toISOString().slice(0, 10) });
      wr(n); f.reset(); renderRe(); toast("Saved.");
    };
    renderRe();

    const cv = sec.querySelector("#ga-cv"), cx = cv.getContext("2d");
    let running = false, shipX = 280, dir = 0, rocks = [], score = 0, raf = 0;
    function drawIdle(msg) {
      cx.fillStyle = "#070a12"; cx.fillRect(0, 0, 560, 170);
      cx.strokeStyle = "#58e6a9"; cx.lineWidth = 2;
      cx.beginPath(); cx.moveTo(shipX, 142); cx.lineTo(shipX - 11, 160); cx.lineTo(shipX + 11, 160); cx.closePath(); cx.stroke();
      cx.fillStyle = "rgba(235,242,255,.75)"; cx.font = "13px ui-monospace, monospace";
      cx.fillText(msg || "Press Play to launch Vector Starfield Dodge", 16, 26);
    }
    drawIdle();
    function step() {
      if (!running) return;
      shipX = Math.max(18, Math.min(542, shipX + dir * 5.2));
      if (Math.random() < 0.08) rocks.push({ x: 16 + Math.random() * 528, y: -10, r: 6 + Math.random() * 7, v: 2.2 + Math.min(3.5, score * 0.04) });
      cx.fillStyle = "#070a12"; cx.fillRect(0, 0, 560, 170);
      cx.strokeStyle = "#58e6a9"; cx.lineWidth = 2;
      cx.beginPath(); cx.moveTo(shipX, 140); cx.lineTo(shipX - 11, 158); cx.lineTo(shipX + 11, 158); cx.closePath(); cx.stroke();
      cx.strokeStyle = "#8fa8ff";
      for (let i = rocks.length - 1; i >= 0; i--) {
        const rk = rocks[i]; rk.y += rk.v;
        cx.beginPath(); cx.arc(rk.x, rk.y, rk.r, 0, Math.PI * 2); cx.stroke();
        if (Math.hypot(rk.x - shipX, rk.y - 149) < rk.r + 9) {
          running = false; sec.querySelector("#ga-play").textContent = "Play Again";
          drawIdle(`Hull hit! Final score: ${score}`); return;
        }
        if (rk.y > 180) { rocks.splice(i, 1); score++; sec.querySelector("#ga-score").textContent = `Score: ${score}`; }
      }
      raf = requestAnimationFrame(step);
    }
    sec.querySelector("#ga-play").onclick = (e) => {
      if (running) { running = false; cancelAnimationFrame(raf); e.target.textContent = "Play"; return; }
      rocks = []; score = 0; shipX = 280; running = true; e.target.textContent = "Pause";
      sec.querySelector("#ga-score").textContent = "Score: 0"; step();
    };
    window.addEventListener("keydown", (e) => { if (!running) return; if (e.key === "ArrowLeft") dir = -1; else if (e.key === "ArrowRight") dir = 1; });
    window.addEventListener("keyup", (e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") dir = 0; });
    cv.addEventListener("pointerdown", (e) => { const r = cv.getBoundingClientRect(); dir = (e.clientX - r.left) < r.width / 2 ? -1 : 1; });
    cv.addEventListener("pointerup", () => { dir = 0; });

    sec.querySelector("#ga-pad").onclick = () => {
      const pads = (navigator.getGamepads ? [...navigator.getGamepads()] : []).filter(Boolean);
      const out = sec.querySelector("#ga-pad-out");
      if (!pads.length) { out.textContent = "No active controller detected — press any button on a USB/Bluetooth gamepad and click Check again."; return; }
      const p = pads[0], ax = (p.axes || []).slice(0, 4).map((v) => (+v || 0).toFixed(3));
      const drift = (p.axes || []).slice(0, 4).some((v) => Math.abs(+v || 0) > 0.08);
      out.innerHTML = `<b>${p.id}</b> · Axes [${ax.join(", ")}] · <span class="pill${drift ? " soon" : ""}">${drift ? "Stick offset >8% (check deadzone)" : "Centered (<8% deadzone)"}</span>`;
    };
  })();
})();
